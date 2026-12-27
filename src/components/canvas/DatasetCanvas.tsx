'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  ControlButton,
  getRectOfNodes,
  Node,
  Edge,
  NodeChange,
  Connection,
  ConnectionMode,
  ReactFlowInstance,
  SelectionMode,
  applyNodeChanges,
  useNodesState,
  useEdgesState,
  useReactFlow,
  OnSelectionChangeParams,
} from 'reactflow'
import { useDndMonitor, useDroppable } from '@dnd-kit/core'
import { useDatasetStore } from '@/store/useDatasetStore'
import { useModelStore } from '@/store/useModelStore'
import { useUIStore } from '@/store/useUIStore'
import { useRLStore } from '@/store/useRLStore'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useRuleStore } from '@/store/useRuleStore'
import { useCanvasStore } from '@/store/useCanvasStore'
import { useWorkspaceStore } from '@/store/useWorkspaceStore'
import { createDoubleTapDetector } from '@/hooks/useDoubleTap'
import { downscaleImage, CANVAS_IMAGE_MAX_DIM } from '@/lib/downscaleImage'
import LabelledDatasetNode from './nodes/LabelledDatasetNode'
import UnlabelledDatasetNode from './nodes/UnlabelledDatasetNode'
import ValidationResultNode from './nodes/ValidationResultNode'
import DataSplitNode from './nodes/DataSplitNode'
import ModelBlockNode from './nodes/ModelBlockNode'
import RLGridworldNode from './nodes/RLGridworldNode'
import DoorNode from './nodes/DoorNode'
import BulbNode from './nodes/BulbNode'
import SensorNode from './nodes/SensorNode'
import ConditionNode from './nodes/ConditionNode'
import SwitchNode from './nodes/SwitchNode'
import LogicNode from './nodes/LogicNode'
import FanNode from './nodes/FanNode'
import AlarmNode from './nodes/AlarmNode'
import ACNode from './nodes/ACNode'
import PhoneUnlockNode from './nodes/PhoneUnlockNode'
import DisplayNode from './nodes/DisplayNode'
import BinNode from './nodes/BinNode'
import TimerNode from './nodes/TimerNode'
import TextNode from './nodes/TextNode'
import ImageNode from './nodes/ImageNode'
import DatasetEdge from './edges/DatasetEdge'
import TestEdge from './edges/TestEdge'
import WorkflowEdge from './edges/WorkflowEdge'
import RuleEdge from './edges/RuleEdge'
import { bestViewport, REVEAL_EVENT, requestReveal, type RevealRequest } from '@/lib/canvas/reveal'

// Rough footprint assumed for a block that hasn't rendered yet (flow units),
// used to find a free spot so click-added blocks land side by side.
const NEW_BLOCK_W = 280
const NEW_BLOCK_H = 240
const NEW_BLOCK_GAP = 40

/**
 * Top-left position for a new block near `center`, stepping outward (sideways
 * first, then rows above/below) until it doesn't overlap an existing block.
 * Prefers spots inside the visible area; falls back to the centre.
 */
function findFreeSpot(
  center: { x: number; y: number },
  nodes: Node[],
  visible: { minX: number; minY: number; maxX: number; maxY: number },
  // Areas covered by floating UI (mission card, Properties panel), in canvas coordinates.
  covered: Array<{ x: number; y: number; w: number; h: number }> = [],
) {
  const start = { x: center.x - NEW_BLOCK_W / 2, y: center.y - NEW_BLOCK_H / 2 }
  const rects = [
    ...nodes.map((n) => ({
      x: n.positionAbsolute?.x ?? n.position.x,
      y: n.positionAbsolute?.y ?? n.position.y,
      w: n.width ?? NEW_BLOCK_W,
      h: n.height ?? NEW_BLOCK_H,
    })),
    ...covered,
  ]
  const pad = NEW_BLOCK_GAP / 2
  const isFree = (x: number, y: number) => rects.every((r) =>
    x + NEW_BLOCK_W + pad <= r.x || r.x + r.w + pad <= x ||
    y + NEW_BLOCK_H + pad <= r.y || r.y + r.h + pad <= y)
  const isVisible = (x: number, y: number) =>
    x >= visible.minX && y >= visible.minY && x + NEW_BLOCK_W <= visible.maxX && y + NEW_BLOCK_H <= visible.maxY

  const offsets: Array<[number, number]> = []
  for (let ring = 0; ring <= 6; ring++) {
    for (let dy = -ring; dy <= ring; dy++) {
      for (let dx = -ring; dx <= ring; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === ring) offsets.push([dx, dy])
      }
    }
  }
  // Keep building along the same row (nearest first, right before left) before starting a row above
  // or below: the canvas is much wider than it is tall on a Chromebook, and rules wire left → right,
  // so a row keeps connected blocks close enough to show together.
  offsets.sort((a, b) =>
    Math.abs(a[1]) - Math.abs(b[1]) || Math.abs(a[0]) - Math.abs(b[0]) || b[0] - a[0] || a[1] - b[1])

  const candidates = offsets.map(([dx, dy]) => ({
    x: start.x + dx * (NEW_BLOCK_W + NEW_BLOCK_GAP),
    y: start.y + dy * (NEW_BLOCK_H + NEW_BLOCK_GAP),
  }))
  return (
    candidates.find((c) => isFree(c.x, c.y) && isVisible(c.x, c.y)) ??
    candidates.find((c) => isFree(c.x, c.y)) ??
    start
  )
}

/**
 * When a block's settings open, the panel floats over the right of the canvas and hides any blocks
 * there (a kid can't click them). Slide the canvas left just enough to uncover them, without pushing
 * blocks off the left edge; if they can't all fit, at least uncover the block being edited.
 */
function KeepBlocksClearOfSettings({ canvasRef }: { canvasRef: React.RefObject<HTMLDivElement> }) {
  const selectedBlockId = useUIStore((s) => s.selectedBlockId)
  const { getViewport, setViewport } = useReactFlow()

  useEffect(() => {
    if (!selectedBlockId || !canvasRef.current) return
    // The panel mounts right after the selection changes.
    const t = window.setTimeout(() => {
      const panel = document.querySelector('[data-properties-panel]')?.getBoundingClientRect()
      const canvas = canvasRef.current?.getBoundingClientRect()
      if (!panel || !canvas) return
      const GAP = 16
      const edge = panel.left - GAP
      // The left edge of the free canvas: past the Data Panel when it's open.
      const dataPanel = document.querySelector('[data-data-panel]')?.getBoundingClientRect()
      const leftLimit = Math.max(canvas.left, dataPanel?.right ?? 0) + GAP

      const rects = Array.from(document.querySelectorAll<HTMLElement>('.react-flow__node')).map((el) => ({
        id: el.dataset.id,
        r: el.getBoundingClientRect(),
      }))
      const hidden = rects.filter(({ r }) => r.right > edge && r.left < panel.right && r.bottom > panel.top && r.top < panel.bottom)
      if (!hidden.length) return
      const needed = Math.max(...hidden.map(({ r }) => r.right - edge))
      const room = Math.max(0, Math.min(...rects.map(({ r }) => r.left)) - leftLimit)
      let shift = Math.min(needed, room)
      const sel = rects.find((x) => x.id === selectedBlockId)
      if (sel && sel.r.right - shift > edge) shift = sel.r.right - edge
      if (shift <= 1) return
      const vp = getViewport()
      setViewport({ x: vp.x - shift, y: vp.y, zoom: vp.zoom }, { duration: 300 })
    }, 80)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBlockId])

  return null
}

/**
 * Pans the canvas when something asks for blocks or dots to be shown (👆 Show me, a block just added
 * by tapping), so they land in the free area and not under the toolbar, a panel or the zoom buttons.
 * Elements that haven't rendered yet (a brand-new block) are waited for briefly.
 */
function RevealOnRequest({ canvasRef }: { canvasRef: React.RefObject<HTMLDivElement> }) {
  // The listener lives as long as the canvas, so read the viewport functions fresh each time
  // (ones captured on the first render can point at a stale viewport).
  const flow = useReactFlow()
  const flowRef = useRef(flow)
  flowRef.current = flow
  useEffect(() => {
    let timer = 0
    const onReveal = (e: Event) => {
      const { selectors = [], pair = false } = (e as CustomEvent<RevealRequest>).detail ?? {}
      window.clearTimeout(timer)
      let tries = 0
      const attempt = () => {
        const canvas = canvasRef.current?.getBoundingClientRect()
        const boxes = selectors
          .map((sel) => document.querySelector(sel)?.getBoundingClientRect())
          .filter((r): r is DOMRect => !!r && (r.width > 0 || r.height > 0))
        if (!canvas || boxes.length < selectors.length) {
          // Not all there yet: wait a little, then make do with what has rendered.
          if (tries++ < 6) {
            timer = window.setTimeout(attempt, 60)
            return
          }
          if (!canvas || !boxes.length) return
        }
        const next = bestViewport(boxes, canvas, flowRef.current.getViewport(), pair)
        if (next) flowRef.current.setViewport(next, { duration: 300 })
      }
      // Let a menu close or a panel open first, so the free area is measured as the kid will see it.
      timer = window.setTimeout(attempt, 80)
    }
    window.addEventListener(REVEAL_EVENT, onReveal)
    return () => {
      window.removeEventListener(REVEAL_EVENT, onReveal)
      window.clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}

/**
 * "Fit to view" that fits blocks into the canvas area kids can actually see: below the toolbar,
 * right of the Data Panel and left of the settings panel (the built-in fit used the whole canvas,
 * so top blocks ended up tucked under the toolbar).
 */
/**
 * Each lab card has its own canvas (see useWorkspaceStore): when it swaps, remember where the old one
 * was looked at and show the new one the way it was left (or fitted, the first time).
 */
function ViewportPerWorkspace() {
  const flow = useReactFlow()
  const flowRef = useRef(flow)
  flowRef.current = flow
  const activeId = useWorkspaceStore((s) => s.activeId)
  const prevId = useRef(activeId)
  useEffect(() => {
    const was = prevId.current
    if (was === activeId) return
    prevId.current = activeId
    // The blocks have already swapped, but the view is still the old canvas's.
    useWorkspaceStore.getState().setViewport(was, flowRef.current.getViewport())
    const saved = useWorkspaceStore.getState().workspaces[activeId]?.viewport
    if (saved) {
      flowRef.current.setViewport(saved)
      return
    }
    // A new canvas: a plain view if empty, otherwise fit its blocks once they have been measured.
    const t = window.setTimeout(() => {
      if (flowRef.current.getNodes().length) flowRef.current.fitView({ padding: 0.2, maxZoom: 1 })
      else flowRef.current.setViewport({ x: 0, y: 0, zoom: 1 })
    }, 80)
    return () => window.clearTimeout(t)
  }, [activeId])
  return null
}

function FitToFreeSpaceButton({ canvasRef }: { canvasRef: React.RefObject<HTMLDivElement> }) {
  const { getNodes, setViewport } = useReactFlow()
  const fit = () => {
    const canvas = canvasRef.current?.getBoundingClientRect()
    const nodes = getNodes().filter((n) => !n.hidden && n.width && n.height)
    if (!canvas || !nodes.length) return
    const rectOf = (sel: string) => document.querySelector(sel)?.getBoundingClientRect()
    const GAP = 16
    const toolbar = rectOf('[data-canvas-toolbar]')
    const dataPanel = rectOf('[data-data-panel]')
    const settings = rectOf('[data-properties-panel]')
    const top = (toolbar ? toolbar.bottom - canvas.top : 0) + GAP
    const left = (dataPanel ? dataPanel.right - canvas.left : 0) + GAP
    const right = (settings ? settings.left - canvas.left : canvas.width) - GAP
    const bottom = canvas.height - GAP
    const b = getRectOfNodes(nodes)
    const PAD = 24
    const zoom = Math.max(0.2, Math.min(1, (right - left - PAD * 2) / b.width, (bottom - top - PAD * 2) / b.height))
    const x = left + (right - left - b.width * zoom) / 2 - b.x * zoom
    const y = top + (bottom - top - b.height * zoom) / 2 - b.y * zoom
    setViewport({ x, y, zoom }, { duration: 300 })
  }
  return (
    <ControlButton onClick={fit} title="Fit all blocks into view" aria-label="Fit all blocks into view">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 30" aria-hidden>
        <path d="M3.692 4.63c0-.53.4-.938.939-.938h5.215V0H4.708C2.13 0 0 2.054 0 4.63v5.216h3.692V4.631zM27.354 0h-5.2v3.692h5.17c.53 0 .984.4.984.939v5.215H32V4.631A4.624 4.624 0 0027.354 0zm.954 24.83c0 .532-.4.94-.939.94h-5.215v3.768h5.215c2.577 0 4.631-2.13 4.631-4.707v-5.139h-3.692v5.139zm-23.677.94c-.531 0-.939-.4-.939-.94v-5.138H0v5.139c0 2.577 2.13 4.707 4.708 4.707h5.138V25.77H4.631z" />
      </svg>
    </ControlButton>
  )
}

function CanvasPaletteDropHandler({ canvasRef }: { canvasRef: React.RefObject<HTMLDivElement> }) {
  const { project, getNodes } = useReactFlow()
  const addLabelledBlock = useDatasetStore((s) => s.addLabelledBlock)
  const addUnlabelledBlock = useDatasetStore((s) => s.addUnlabelledBlock)
  const addModelBlockWithType = useModelStore((s) => s.addModelBlockWithType)
  const addModelBlockFromSaved = useModelStore((s) => s.addModelBlockFromSaved)
  const addRLBlock = useRLStore((s) => s.addRLBlock)
  const addDoorBlock = useWorkflowStore((s) => s.addDoorBlock)
  const addBulbBlock = useWorkflowStore((s) => s.addBulbBlock)
  const addDatasetToCanvas = useDatasetStore((s) => s.addDatasetToCanvas)
  const addToast = useUIStore((s) => s.addToast)
  const addSensorBlock = useRuleStore((s) => s.addSensorBlock)
  const addConditionBlock = useRuleStore((s) => s.addConditionBlock)
  const addSwitchBlock = useRuleStore((s) => s.addSwitchBlock)
  const addLogicBlock = useRuleStore((s) => s.addLogicBlock)
  const addFanBlock = useRuleStore((s) => s.addFanBlock)
  const addAlarmBlock = useRuleStore((s) => s.addAlarmBlock)
  const addACBlock = useRuleStore((s) => s.addACBlock)
  const addPhoneUnlockBlock = useRuleStore((s) => s.addPhoneUnlockBlock)
  const addDisplayBlock = useRuleStore((s) => s.addDisplayBlock)
  const addBinBlock = useRuleStore((s) => s.addBinBlock)
  const addTimerBlock = useRuleStore((s) => s.addTimerBlock)
  const quickAddRequest = useUIStore((s) => s.quickAddRequest)
  const clearQuickAddRequest = useUIStore((s) => s.clearQuickAddRequest)
  const flashBlock = useUIStore((s) => s.flashBlock)

  // Shared blockType → store-action dispatch, used by both drag-drop and
  // click-to-add. Returns the new block's id (read back from the store right
  // after the synchronous `set`) so the caller can flash/select it.
  const addBlockByType = (blockType: string, pos: { x: number; y: number }): string | undefined => {
    if (blockType === 'labelled') { addLabelledBlock(pos); return useDatasetStore.getState().labelledBlocks.at(-1)?.id }
    if (blockType === 'unlabelled') { addUnlabelledBlock(pos); return useDatasetStore.getState().unlabelledBlocks.at(-1)?.id }
    if (blockType === 'model-image-supervised') { addModelBlockWithType('image-supervised', pos); return useModelStore.getState().modelBlocks.at(-1)?.id }
    if (blockType === 'model-image-unsupervised') { addModelBlockWithType('image-unsupervised', pos); return useModelStore.getState().modelBlocks.at(-1)?.id }
    if (blockType === 'model-text-corpus') { addModelBlockWithType('text-corpus', pos); return useModelStore.getState().modelBlocks.at(-1)?.id }
    if (blockType === 'model-text-supervised') { addModelBlockWithType('text-supervised', pos); return useModelStore.getState().modelBlocks.at(-1)?.id }
    if (blockType === 'model-text-unsupervised') { addModelBlockWithType('text-unsupervised', pos); return useModelStore.getState().modelBlocks.at(-1)?.id }
    if (blockType === 'rl-gridworld') { addRLBlock(pos); return useRLStore.getState().rlBlocks.at(-1)?.id }
    if (blockType === 'door') { addDoorBlock(pos); return useWorkflowStore.getState().doorBlocks.at(-1)?.id }
    if (blockType === 'bulb') { addBulbBlock(pos); return useWorkflowStore.getState().bulbBlocks.at(-1)?.id }
    if (blockType === 'sensor-temperature') { addSensorBlock('temperature', pos); return useRuleStore.getState().sensorBlocks.at(-1)?.id }
    if (blockType === 'sensor-light') { addSensorBlock('light', pos); return useRuleStore.getState().sensorBlocks.at(-1)?.id }
    if (blockType === 'sensor-motion') { addSensorBlock('motion', pos); return useRuleStore.getState().sensorBlocks.at(-1)?.id }
    if (blockType === 'sensor-humidity') { addSensorBlock('humidity', pos); return useRuleStore.getState().sensorBlocks.at(-1)?.id }
    if (blockType === 'sensor-text') { addSensorBlock('text-input', pos); return useRuleStore.getState().sensorBlocks.at(-1)?.id }
    if (blockType === 'condition') { addConditionBlock(pos); return useRuleStore.getState().conditionBlocks.at(-1)?.id }
    if (blockType === 'switch') { addSwitchBlock(pos); return useRuleStore.getState().switchBlocks.at(-1)?.id }
    if (blockType === 'logic-and') { addLogicBlock('and', pos); return useRuleStore.getState().logicBlocks.at(-1)?.id }
    if (blockType === 'logic-or') { addLogicBlock('or', pos); return useRuleStore.getState().logicBlocks.at(-1)?.id }
    if (blockType === 'logic-not') { addLogicBlock('not', pos); return useRuleStore.getState().logicBlocks.at(-1)?.id }
    if (blockType === 'fan') { addFanBlock(pos); return useRuleStore.getState().fanBlocks.at(-1)?.id }
    if (blockType === 'alarm') { addAlarmBlock(pos); return useRuleStore.getState().alarmBlocks.at(-1)?.id }
    if (blockType === 'ac') { addACBlock(pos); return useRuleStore.getState().acBlocks.at(-1)?.id }
    if (blockType === 'phoneunlock') { addPhoneUnlockBlock(pos); return useRuleStore.getState().phoneUnlockBlocks.at(-1)?.id }
    if (blockType === 'display') { addDisplayBlock(pos); return useRuleStore.getState().displayBlocks.at(-1)?.id }
    if (blockType === 'bin') { addBinBlock(pos); return useRuleStore.getState().binBlocks.at(-1)?.id }
    if (blockType === 'timer') { addTimerBlock(pos); return useRuleStore.getState().timerBlocks.at(-1)?.id }
    return undefined
  }

  useDndMonitor({
    onDragEnd(event) {
      if (!event.over || event.over.id !== 'canvas-drop') return
      const dragType = event.active.data.current?.type

      if (!canvasRef.current) return
      const bounds = canvasRef.current.getBoundingClientRect()
      const activator = event.activatorEvent as MouseEvent
      const flowPos = project({
        x: activator.clientX + event.delta.x - bounds.left,
        y: activator.clientY + event.delta.y - bounds.top,
      })

      if (dragType === 'block-palette') {
        addBlockByType(event.active.data.current?.blockType, flowPos)
        return
      }

      if (dragType === 'trained-model') {
        const model = event.active.data.current?.model
        if (model) addModelBlockFromSaved(model, flowPos)
        return
      }

      if (dragType === 'saved-dataset') {
        const dataset = event.active.data.current?.dataset
        if (dataset) {
          addDatasetToCanvas(dataset.id, flowPos)
          addToast(`📂 "${dataset.name}" loaded!`, 'success')
        }
        return
      }
    },
  })

  // Click-to-add (CanvasToolbar palette items): place the new block near the
  // center of the currently visible canvas — not a hardcoded canvas-space
  // default — so it's never off-screen after the user has panned/zoomed, and
  // beside (not on top of) blocks already there.
  useEffect(() => {
    if (!quickAddRequest || !canvasRef.current) return
    const bounds = canvasRef.current.getBoundingClientRect()
    // Visible area minus the floating toolbar along the top edge
    const topLeft = project({ x: 16, y: 80 })
    const bottomRight = project({ x: bounds.width - 16, y: bounds.height - 16 })
    const visible = { minX: topLeft.x, minY: topLeft.y, maxX: bottomRight.x, maxY: bottomRight.y }
    // Don't drop new blocks underneath floating panels (anything tagged data-canvas-avoid) or the zoom buttons.
    const covered = Array.from(document.querySelectorAll('[data-canvas-avoid], .react-flow__controls')).map((el) => {
      const r = el.getBoundingClientRect()
      const a = project({ x: r.left - bounds.left, y: r.top - bounds.top })
      const b = project({ x: r.right - bounds.left, y: r.bottom - bounds.top })
      return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }
    })
    const pos = findFreeSpot(project({ x: bounds.width / 2, y: bounds.height / 2 }), getNodes(), visible, covered)
    const id = addBlockByType(quickAddRequest.blockType, pos)
    // The only free spot may be partly off-screen on a small Chromebook screen: once the block has
    // rendered (real size, not a guess), slide the view just enough to show all of it, dots included.
    if (id) {
      // The new block first; the rest of the build too if it all fits without shrinking much.
      requestReveal([`.react-flow__node[data-id="${id}"]`, ...getNodes().map((n) => `.react-flow__node[data-id="${n.id}"]`)])
      flashBlock(id)
    }
    clearQuickAddRequest()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickAddRequest])

  return null
}

const nodeTypes = {
  labelled: LabelledDatasetNode,
  unlabelled: UnlabelledDatasetNode,
  validation: ValidationResultNode,
  split: DataSplitNode,
  model: ModelBlockNode,
  'rl-gridworld': RLGridworldNode,
  door: DoorNode,
  bulb: BulbNode,
  sensor: SensorNode,
  condition: ConditionNode,
  switch: SwitchNode,
  logic: LogicNode,
  fan: FanNode,
  alarm: AlarmNode,
  ac: ACNode,
  phoneunlock: PhoneUnlockNode,
  display: DisplayNode,
  bin: BinNode,
  timer: TimerNode,
  text: TextNode,
  image: ImageNode,
}

// Node types that open a Properties panel on double-click (text/image edit inline instead)
type InspectableType = Parameters<ReturnType<typeof useUIStore.getState>['setSelectedBlock']>[1]
const INSPECTABLE_TYPES = new Set<string>([
  'labelled', 'unlabelled', 'model', 'rl-gridworld', 'sensor', 'condition', 'timer', 'logic', 'switch',
  'fan', 'alarm', 'ac', 'phoneunlock', 'display', 'bin', 'door', 'bulb',
])

const edgeTypes = {
  dataset: DatasetEdge,
  test: TestEdge,
  workflow: WorkflowEdge,
  rule: RuleEdge,
}

// Rule-graph handles that expect a boolean-producing block (Condition/Logic/
// Timer/Switch) as their source — a raw Sensor id never resolves here.
const SENSOR_BLOCKED_HANDLES: Record<string, string> = {
  'logic-in-1': 'a Logic gate', 'logic-in-2': 'a Logic gate', 'logic-in': 'a Logic gate',
  'timer-in': 'a Timer',
  'door-in': 'a Door', 'bulb-in': 'a Bulb', 'fan-in': 'a Fan', 'alarm-in': 'an Alarm', 'ac-in': 'an AC', 'phoneunlock-in': 'a Phone Unlock', 'display-in': 'a Display', 'bin-in': 'a Waste Bin',
}

export default function DatasetCanvas() {
  const labelledBlocks = useDatasetStore((s) => s.labelledBlocks)
  const unlabelledBlocks = useDatasetStore((s) => s.unlabelledBlocks)
  const updateBlockPosition = useDatasetStore((s) => s.updateBlockPosition)
  const removeLabelledBlock = useDatasetStore((s) => s.removeLabelledBlock)
  const removeUnlabelledBlock = useDatasetStore((s) => s.removeUnlabelledBlock)
  const modelBlocks = useModelStore((s) => s.modelBlocks)
  const updateModelBlockPosition = useModelStore((s) => s.updateModelBlockPosition)
  const updateModelBlock = useModelStore((s) => s.updateModelBlock)
  const removeModelBlock = useModelStore((s) => s.removeModelBlock)
  const rlBlocks = useRLStore((s) => s.rlBlocks)
  const updateRLBlockPosition = useRLStore((s) => s.updateRLBlockPosition)
  const removeRLBlock = useRLStore((s) => s.removeRLBlock)
  const doorBlocks = useWorkflowStore((s) => s.doorBlocks)
  const updateDoorBlockPosition = useWorkflowStore((s) => s.updateDoorBlockPosition)
  const updateDoorBlock = useWorkflowStore((s) => s.updateDoorBlock)
  const removeDoorBlock = useWorkflowStore((s) => s.removeDoorBlock)
  const bulbBlocks = useWorkflowStore((s) => s.bulbBlocks)
  const updateBulbBlockPosition = useWorkflowStore((s) => s.updateBulbBlockPosition)
  const updateBulbBlock = useWorkflowStore((s) => s.updateBulbBlock)
  const removeBulbBlock = useWorkflowStore((s) => s.removeBulbBlock)

  // Rule store
  const sensorBlocks = useRuleStore((s) => s.sensorBlocks)
  const conditionBlocks = useRuleStore((s) => s.conditionBlocks)
  const switchBlocks = useRuleStore((s) => s.switchBlocks)
  const logicBlocks = useRuleStore((s) => s.logicBlocks)
  const fanBlocks = useRuleStore((s) => s.fanBlocks)
  const alarmBlocks = useRuleStore((s) => s.alarmBlocks)
  const acBlocks = useRuleStore((s) => s.acBlocks)
  const phoneUnlockBlocks = useRuleStore((s) => s.phoneUnlockBlocks)
  const displayBlocks = useRuleStore((s) => s.displayBlocks)
  const binBlocks = useRuleStore((s) => s.binBlocks)
  const timerBlocks = useRuleStore((s) => s.timerBlocks)
  const updateSensorBlockPosition = useRuleStore((s) => s.updateSensorBlockPosition)
  const removeSensorBlock = useRuleStore((s) => s.removeSensorBlock)
  const updateConditionBlockPosition = useRuleStore((s) => s.updateConditionBlockPosition)
  const updateConditionBlock = useRuleStore((s) => s.updateConditionBlock)
  const removeConditionBlock = useRuleStore((s) => s.removeConditionBlock)
  const updateSwitchBlockPosition = useRuleStore((s) => s.updateSwitchBlockPosition)
  const removeSwitchBlock = useRuleStore((s) => s.removeSwitchBlock)
  const updateLogicBlockPosition = useRuleStore((s) => s.updateLogicBlockPosition)
  const updateLogicBlock = useRuleStore((s) => s.updateLogicBlock)
  const removeLogicBlock = useRuleStore((s) => s.removeLogicBlock)
  const updateFanBlockPosition = useRuleStore((s) => s.updateFanBlockPosition)
  const updateFanBlock = useRuleStore((s) => s.updateFanBlock)
  const removeFanBlock = useRuleStore((s) => s.removeFanBlock)
  const updateAlarmBlockPosition = useRuleStore((s) => s.updateAlarmBlockPosition)
  const updateAlarmBlock = useRuleStore((s) => s.updateAlarmBlock)
  const removeAlarmBlock = useRuleStore((s) => s.removeAlarmBlock)
  const updateACBlockPosition = useRuleStore((s) => s.updateACBlockPosition)
  const updateACBlock = useRuleStore((s) => s.updateACBlock)
  const removeACBlock = useRuleStore((s) => s.removeACBlock)
  const updatePhoneUnlockBlockPosition = useRuleStore((s) => s.updatePhoneUnlockBlockPosition)
  const updatePhoneUnlockBlock = useRuleStore((s) => s.updatePhoneUnlockBlock)
  const removePhoneUnlockBlock = useRuleStore((s) => s.removePhoneUnlockBlock)
  const updateDisplayBlockPosition = useRuleStore((s) => s.updateDisplayBlockPosition)
  const updateDisplayBlock = useRuleStore((s) => s.updateDisplayBlock)
  const removeDisplayBlock = useRuleStore((s) => s.removeDisplayBlock)
  const updateBinBlockPosition = useRuleStore((s) => s.updateBinBlockPosition)
  const updateBinBlock = useRuleStore((s) => s.updateBinBlock)
  const removeBinBlock = useRuleStore((s) => s.removeBinBlock)
  const updateTimerBlockPosition = useRuleStore((s) => s.updateTimerBlockPosition)
  const updateTimerBlock = useRuleStore((s) => s.updateTimerBlock)
  const removeTimerBlock = useRuleStore((s) => s.removeTimerBlock)
  const evaluateGraph = useRuleStore((s) => s.evaluateGraph)
  const tickTimers = useRuleStore((s) => s.tickTimers)

  // Canvas annotations (text)
  const textBlocks = useCanvasStore((s) => s.textBlocks)
  const addTextBlock = useCanvasStore((s) => s.addTextBlock)
  const updateTextBlockPosition = useCanvasStore((s) => s.updateTextBlockPosition)
  const removeTextBlock = useCanvasStore((s) => s.removeTextBlock)

  // Canvas annotations (pasted images)
  const imageBlocks = useCanvasStore((s) => s.imageBlocks)
  const addImageBlock = useCanvasStore((s) => s.addImageBlock)
  const updateImageBlockPosition = useCanvasStore((s) => s.updateImageBlockPosition)
  const removeImageBlock = useCanvasStore((s) => s.removeImageBlock)

  const selectedBlockId = useUIStore((s) => s.selectedBlockId)
  const clearSelectedBlock = useUIStore((s) => s.clearSelectedBlock)
  const setSelectedBlock = useUIStore((s) => s.setSelectedBlock)
  const leftPanelCollapsed = useUIStore((s) => s.leftPanelCollapsed)
  const canvasTool = useUIStore((s) => s.canvasTool)
  const setCanvasTool = useUIStore((s) => s.setCanvasTool)
  const canvasInteractive = useUIStore((s) => s.canvasInteractive)
  const setCanvasSelection = useUIStore((s) => s.setCanvasSelection)
  const dataBankWidth = useUIStore((s) => s.dataBankWidth)
  const addToast = useUIStore((s) => s.addToast)
  const flashBlock = useUIStore((s) => s.flashBlock)

  const { setNodeRef: setCanvasDropRef, isOver: isModelDragOver } = useDroppable({ id: 'canvas-drop' })
  const canvasRef = useRef<HTMLDivElement>(null)
  const rfInstanceRef = useRef<ReactFlowInstance | null>(null)

  // Brief highlight ring over a block just placed via click-to-add, so it's
  // unmistakable even though it now always lands in the visible viewport.
  const justAddedBlockId = useUIStore((s) => s.justAddedBlockId)
  const [flashRect, setFlashRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null)
  useEffect(() => {
    if (!justAddedBlockId) { setFlashRect(null); return }
    let raf: number
    const measure = () => {
      const node = rfInstanceRef.current?.getNode(justAddedBlockId)
      if (!node) { raf = requestAnimationFrame(measure); return }
      const viewport = rfInstanceRef.current!.getViewport()
      const width = node.width ?? 180
      const height = node.height ?? 60
      setFlashRect({
        left: viewport.x + node.position.x * viewport.zoom,
        top: viewport.y + node.position.y * viewport.zoom,
        width: width * viewport.zoom,
        height: height * viewport.zoom,
      })
    }
    raf = requestAnimationFrame(measure)
    return () => cancelAnimationFrame(raf)
  }, [justAddedBlockId])

  const isDraggingRef = useRef(false)
  useDndMonitor({
    onDragStart: () => { isDraggingRef.current = true },
    onDragEnd: () => { isDraggingRef.current = false },
    onDragCancel: () => { isDraggingRef.current = false },
  })

  const [rfNodes, setRfNodes] = useNodesState([])
  const [rfEdges, setRfEdges] = useEdgesState<Edge[]>([])

  // Sync Zustand blocks → RF nodes
  useEffect(() => {
    setRfNodes((current) => {
      const pos = (id: string) => current.find((n) => n.id === id)?.position
      // Rebuilding nodes fresh on every block-array change (e.g. editing a
      // property, not just moving/adding) would otherwise silently drop
      // React Flow's own click-selection state, deselecting whatever the
      // user has selected the moment they change any of its data.
      const isSelected = (id: string) => current.find((n) => n.id === id)?.selected
      const nodes = [
        ...labelledBlocks.map((b) => ({ id: b.id, type: 'labelled', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...unlabelledBlocks.map((b) => ({ id: b.id, type: 'unlabelled', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...modelBlocks.map((b) => ({ id: b.id, type: 'model', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...rlBlocks.map((b) => ({ id: b.id, type: 'rl-gridworld', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...doorBlocks.map((b) => ({ id: b.id, type: 'door', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...bulbBlocks.map((b) => ({ id: b.id, type: 'bulb', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...sensorBlocks.map((b) => ({ id: b.id, type: 'sensor', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...conditionBlocks.map((b) => ({ id: b.id, type: 'condition', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...switchBlocks.map((b) => ({ id: b.id, type: 'switch', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...logicBlocks.map((b) => ({ id: b.id, type: 'logic', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...fanBlocks.map((b) => ({ id: b.id, type: 'fan', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...alarmBlocks.map((b) => ({ id: b.id, type: 'alarm', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...acBlocks.map((b) => ({ id: b.id, type: 'ac', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...phoneUnlockBlocks.map((b) => ({ id: b.id, type: 'phoneunlock', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...displayBlocks.map((b) => ({ id: b.id, type: 'display', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...binBlocks.map((b) => ({ id: b.id, type: 'bin', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...timerBlocks.map((b) => ({ id: b.id, type: 'timer', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...textBlocks.map((b) => ({ id: b.id, type: 'text', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
        ...imageBlocks.map((b) => ({ id: b.id, type: 'image', position: pos(b.id) ?? b.position, selected: isSelected(b.id), data: { block: b } } as Node)),
      ]
      // Nodes paint in array order (later = on top). Blocks are grouped by
      // type above, so a freshly-added node of an "earlier" type would
      // otherwise render behind pre-existing nodes of a "later" type — push
      // the just-added one to the end so it's always visible while it flashes.
      if (justAddedBlockId) {
        const i = nodes.findIndex((n) => n.id === justAddedBlockId)
        if (i !== -1) nodes.push(...nodes.splice(i, 1))
      }
      return nodes
    })
  }, [labelledBlocks, unlabelledBlocks, modelBlocks, rlBlocks, doorBlocks, bulbBlocks,
      sensorBlocks, conditionBlocks, switchBlocks, logicBlocks, fanBlocks, alarmBlocks, acBlocks, phoneUnlockBlocks, displayBlocks, binBlocks, timerBlocks, textBlocks, imageBlocks,
      justAddedBlockId, setRfNodes])

  // Sync linked IDs → RF edges
  useEffect(() => {
    setRfEdges([
      // Training edges: labelled → model
      ...modelBlocks.filter((b) => b.linkedBlockId !== null).map((b) => ({
        id: `edge-${b.linkedBlockId}-${b.id}`,
        source: b.linkedBlockId!, sourceHandle: 'out',
        target: b.id, targetHandle: 'in',
        type: 'dataset',
        animated: b.status === 'loading' || b.status === 'training',
      } as Edge)),
      // Test edges: unlabelled → model
      ...modelBlocks.filter((b) => b.testLinkedBlockId !== null).map((b) => ({
        id: `test-edge-${b.testLinkedBlockId}-${b.id}`,
        source: b.testLinkedBlockId!, sourceHandle: 'test-out',
        target: b.id, targetHandle: 'test-in',
        type: 'test',
        animated: b.testStatus === 'running',
      } as Edge)),
      // sensor → model (live text inference)
      ...modelBlocks.filter((b) => b.liveLinkedSensorId != null).map((b) => ({
        id: `live-${b.liveLinkedSensorId}-${b.id}`,
        source: b.liveLinkedSensorId!, sourceHandle: 'sensor-out',
        target: b.id, targetHandle: 'live-in',
        type: 'workflow',
      } as Edge)),
      // model → condition (unified IF block in model mode)
      ...conditionBlocks.filter((b) => b.linkedModelId != null).map((b) => ({
        id: `model-cond-${b.linkedModelId}-${b.id}`,
        source: b.linkedModelId!, sourceHandle: 'prediction-out',
        target: b.id, targetHandle: 'condition-in',
        type: 'workflow',
      } as Edge)),

      // ── Rule edges ──────────────────────────────────────────────────────
      // sensor → condition
      ...conditionBlocks.filter((b) => b.linkedSensorId !== null).map((b) => ({
        id: `rule-sense-${b.linkedSensorId}-${b.id}`,
        source: b.linkedSensorId!, sourceHandle: 'sensor-out',
        target: b.id, targetHandle: 'condition-in',
        type: 'rule',
      } as Edge)),
      // condition/logic → logic input 1
      ...logicBlocks.filter((b) => b.linkedInputIds[0] !== null).map((b) => ({
        id: `rule-logic1-${b.linkedInputIds[0]}-${b.id}`,
        source: b.linkedInputIds[0]!, sourceHandle: 'rule-out',
        target: b.id, targetHandle: b.logicType === 'not' ? 'logic-in' : 'logic-in-1',
        type: 'rule',
      } as Edge)),
      // condition/logic → logic input 2
      ...logicBlocks.filter((b) => b.linkedInputIds[1] !== null).map((b) => ({
        id: `rule-logic2-${b.linkedInputIds[1]}-${b.id}`,
        source: b.linkedInputIds[1]!, sourceHandle: 'rule-out',
        target: b.id, targetHandle: 'logic-in-2',
        type: 'rule',
      } as Edge)),
      // rule → fan
      ...fanBlocks.filter((b) => b.linkedRuleBlockId !== null).map((b) => ({
        id: `rule-fan-${b.linkedRuleBlockId}-${b.id}`,
        source: b.linkedRuleBlockId!, sourceHandle: 'rule-out',
        target: b.id, targetHandle: 'fan-in',
        type: 'rule',
      } as Edge)),
      // rule → alarm
      ...alarmBlocks.filter((b) => b.linkedRuleBlockId !== null).map((b) => ({
        id: `rule-alarm-${b.linkedRuleBlockId}-${b.id}`,
        source: b.linkedRuleBlockId!, sourceHandle: 'rule-out',
        target: b.id, targetHandle: 'alarm-in',
        type: 'rule',
      } as Edge)),
      // rule/logic → timer (trigger)
      ...timerBlocks.filter((b) => b.linkedRuleBlockId !== null).map((b) => ({
        id: `rule-timer-${b.linkedRuleBlockId}-${b.id}`,
        source: b.linkedRuleBlockId!, sourceHandle: 'rule-out',
        target: b.id, targetHandle: 'timer-in',
        type: 'rule',
      } as Edge)),
      // rule/timer → AC
      ...acBlocks.filter((b) => b.linkedRuleBlockId !== null).map((b) => ({
        id: `rule-ac-${b.linkedRuleBlockId}-${b.id}`,
        source: b.linkedRuleBlockId!, sourceHandle: 'rule-out',
        target: b.id, targetHandle: 'ac-in',
        type: 'rule',
      } as Edge)),
      // rule/timer/model → phone unlock
      ...phoneUnlockBlocks.filter((b) => b.linkedRuleBlockId !== null).map((b) => ({
        id: `rule-phoneunlock-${b.linkedRuleBlockId}-${b.id}`,
        source: b.linkedRuleBlockId!, sourceHandle: 'rule-out',
        target: b.id, targetHandle: 'phoneunlock-in',
        type: 'rule',
      } as Edge)),
      // rule/timer/model → display
      ...displayBlocks.filter((b) => b.linkedRuleBlockId !== null).map((b) => ({
        id: `rule-display-${b.linkedRuleBlockId}-${b.id}`,
        source: b.linkedRuleBlockId!, sourceHandle: 'rule-out',
        target: b.id, targetHandle: 'display-in',
        type: 'rule',
      } as Edge)),
      // rule/timer/model → waste bin
      ...binBlocks.filter((b) => b.linkedRuleBlockId !== null).map((b) => ({
        id: `rule-bin-${b.linkedRuleBlockId}-${b.id}`,
        source: b.linkedRuleBlockId!, sourceHandle: 'rule-out',
        target: b.id, targetHandle: 'bin-in',
        type: 'rule',
      } as Edge)),
      // rule → door (rule-based)
      ...doorBlocks.filter((b) => b.linkedRuleBlockId != null).map((b) => ({
        id: `rule-door-${b.linkedRuleBlockId}-${b.id}`,
        source: b.linkedRuleBlockId!, sourceHandle: 'rule-out',
        target: b.id, targetHandle: 'door-in',
        type: 'rule',
      } as Edge)),
      // rule → bulb (rule-based)
      ...bulbBlocks.filter((b) => b.linkedRuleBlockId != null).map((b) => ({
        id: `rule-bulb-${b.linkedRuleBlockId}-${b.id}`,
        source: b.linkedRuleBlockId!, sourceHandle: 'rule-out',
        target: b.id, targetHandle: 'bulb-in',
        type: 'rule',
      } as Edge)),
    ])
  }, [modelBlocks, doorBlocks, bulbBlocks,
      conditionBlocks, logicBlocks, fanBlocks, alarmBlocks, acBlocks, phoneUnlockBlocks, displayBlocks, binBlocks, timerBlocks, setRfEdges])

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setRfNodes((nds) => applyNodeChanges(changes, nds))
      for (const change of changes) {
        if (change.type === 'position' && !change.dragging && change.position) {
          const { id, position: p } = change
          if (modelBlocks.some((b) => b.id === id)) updateModelBlockPosition(id, p)
          else if (rlBlocks.some((b) => b.id === id)) updateRLBlockPosition(id, p)
          else if (doorBlocks.some((b) => b.id === id)) updateDoorBlockPosition(id, p)
          else if (bulbBlocks.some((b) => b.id === id)) updateBulbBlockPosition(id, p)
          else if (sensorBlocks.some((b) => b.id === id)) updateSensorBlockPosition(id, p)
          else if (conditionBlocks.some((b) => b.id === id)) updateConditionBlockPosition(id, p)
          else if (switchBlocks.some((b) => b.id === id)) updateSwitchBlockPosition(id, p)
          else if (logicBlocks.some((b) => b.id === id)) updateLogicBlockPosition(id, p)
          else if (fanBlocks.some((b) => b.id === id)) updateFanBlockPosition(id, p)
          else if (alarmBlocks.some((b) => b.id === id)) updateAlarmBlockPosition(id, p)
          else if (acBlocks.some((b) => b.id === id)) updateACBlockPosition(id, p)
          else if (phoneUnlockBlocks.some((b) => b.id === id)) updatePhoneUnlockBlockPosition(id, p)
          else if (displayBlocks.some((b) => b.id === id)) updateDisplayBlockPosition(id, p)
          else if (binBlocks.some((b) => b.id === id)) updateBinBlockPosition(id, p)
          else if (timerBlocks.some((b) => b.id === id)) updateTimerBlockPosition(id, p)
          else if (textBlocks.some((b) => b.id === id)) updateTextBlockPosition(id, p)
          else if (imageBlocks.some((b) => b.id === id)) updateImageBlockPosition(id, p)
          else {
            const type = labelledBlocks.some((b) => b.id === id) ? 'labelled' : 'unlabelled'
            updateBlockPosition(id, type, p)
          }
        }
      }
    },
    [
      labelledBlocks, modelBlocks, rlBlocks, doorBlocks, bulbBlocks,
      sensorBlocks, conditionBlocks, switchBlocks, logicBlocks, fanBlocks, alarmBlocks, acBlocks, phoneUnlockBlocks, displayBlocks, binBlocks, timerBlocks, textBlocks, imageBlocks,
      updateBlockPosition, updateModelBlockPosition, updateRLBlockPosition,
      updateDoorBlockPosition, updateBulbBlockPosition,
      updateSensorBlockPosition, updateConditionBlockPosition, updateSwitchBlockPosition, updateLogicBlockPosition,
      updateFanBlockPosition, updateAlarmBlockPosition, updateACBlockPosition, updatePhoneUnlockBlockPosition, updateDisplayBlockPosition, updateBinBlockPosition, updateTimerBlockPosition, updateTextBlockPosition,
      updateImageBlockPosition, setRfNodes,
    ]
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return
      const { source, target, targetHandle, sourceHandle } = connection

      // ── ML pipeline ──────────────────────────────────────────────────────
      if (targetHandle === 'test-in') {
        updateModelBlock(target, { testLinkedBlockId: source, testStatus: 'idle', testResults: null })
      } else if (targetHandle === 'in') {
        const current = modelBlocks.find((b) => b.id === target)
        if (current?.trainedModelId) {
          // Model already trained — just update the linked block. Don't auto-reset;
          // the user must explicitly retrain if they want to update the model.
          updateModelBlock(target, { linkedBlockId: source })
        } else {
          updateModelBlock(target, { linkedBlockId: source, status: 'idle', trainedModelId: null, trainedLinkedBlockId: null, testStatus: 'idle', testResults: null })
        }
      } else if (targetHandle === 'door-in') {
        updateDoorBlock(target, { linkedRuleBlockId: source, isOpen: false })
        evaluateGraph()
      } else if (targetHandle === 'bulb-in') {
        updateBulbBlock(target, { linkedRuleBlockId: source, isOn: false })
        evaluateGraph()
      }

      // ── Rule pipeline ────────────────────────────────────────────────────
      else if (targetHandle === 'condition-in') {
        if (sourceHandle === 'prediction-out') {
          updateConditionBlock(target, { linkedModelId: source, linkedSensorId: null, currentOutput: null })
        } else {
          const sensor = sensorBlocks.find((b) => b.id === source)
          if (sensor?.sensorType === 'motion') {
            updateConditionBlock(target, { linkedSensorId: source, linkedModelId: null, currentOutput: null, operator: 'is', threshold: null })
          } else if (sensor?.sensorType === 'text-input') {
            updateConditionBlock(target, { linkedSensorId: source, linkedModelId: null, currentOutput: null, operator: '==', threshold: '' })
          } else {
            updateConditionBlock(target, { linkedSensorId: source, linkedModelId: null, currentOutput: null, operator: '>', threshold: null })
          }
        }
        evaluateGraph()
      } else if (targetHandle === 'logic-in-1') {
        const block = logicBlocks.find((b) => b.id === target)
        if (block) {
          const ids = [...block.linkedInputIds]
          ids[0] = source
          updateLogicBlock(target, { linkedInputIds: ids })
          evaluateGraph()
        }
      } else if (targetHandle === 'logic-in-2') {
        const block = logicBlocks.find((b) => b.id === target)
        if (block) {
          const ids = [...block.linkedInputIds]
          ids[1] = source
          updateLogicBlock(target, { linkedInputIds: ids })
          evaluateGraph()
        }
      } else if (targetHandle === 'logic-in') {
        updateLogicBlock(target, { linkedInputIds: [source] })
        evaluateGraph()
      } else if (targetHandle === 'fan-in') {
        updateFanBlock(target, { linkedRuleBlockId: source, isOn: false })
        evaluateGraph()
      } else if (targetHandle === 'alarm-in') {
        updateAlarmBlock(target, { linkedRuleBlockId: source, isOn: false })
        evaluateGraph()
      } else if (targetHandle === 'ac-in') {
        updateACBlock(target, { linkedRuleBlockId: source, isOn: false })
        evaluateGraph()
      } else if (targetHandle === 'phoneunlock-in') {
        updatePhoneUnlockBlock(target, { linkedRuleBlockId: source, isOn: false })
        evaluateGraph()
      } else if (targetHandle === 'display-in') {
        updateDisplayBlock(target, { linkedRuleBlockId: source, isOn: false })
        evaluateGraph()
      } else if (targetHandle === 'bin-in') {
        updateBinBlock(target, { linkedRuleBlockId: source, isOn: false })
        evaluateGraph()
      } else if (targetHandle === 'timer-in') {
        updateTimerBlock(target, { linkedRuleBlockId: source, isRunning: false, currentOutput: null, lastTriggerInput: null })
        evaluateGraph()
      } else if (targetHandle === 'live-in') {
        const sensor = sensorBlocks.find((b) => b.id === source)
        if (sensor?.sensorType === 'text-input') {
          updateModelBlock(target, { liveLinkedSensorId: source, liveResult: null })
          evaluateGraph()
        }
      }
    },
    [
      updateModelBlock, updateDoorBlock, updateBulbBlock,
      updateConditionBlock, updateLogicBlock, updateFanBlock, updateAlarmBlock,
      updateACBlock, updatePhoneUnlockBlock, updateDisplayBlock, updateBinBlock, updateTimerBlock,
      logicBlocks, sensorBlocks, evaluateGraph, modelBlocks,
    ]
  )

  // Kids sometimes wire a Switch into an IF block's sensor-input handle by habit —
  // that silently stores the Switch's id as linkedSensorId, which never resolves
  // against sensorBlocks in evaluateGraph(), leaving the condition stuck forever.
  // Sensors have the mirror-image problem: wired straight into a Logic gate,
  // Timer, or actuator, their raw value never appears in evaluateGraph()'s
  // resolved boolean map, so the block is silently dead forever too. Refuse
  // both at the connection layer instead.
  const isValidConnection = useCallback(
    (connection: Connection | Edge) => {
      if (connection.targetHandle === 'condition-in') {
        if (connection.sourceHandle === 'prediction-out') return true
        return sensorBlocks.some((b) => b.id === connection.source)
      }
      if (connection.targetHandle && SENSOR_BLOCKED_HANDLES[connection.targetHandle]) {
        return !sensorBlocks.some((b) => b.id === connection.source)
      }
      return true
    },
    [sensorBlocks]
  )

  // Let kids know *why* a drag onto an IF block's input got refused, instead of
  // it just silently snapping back. isValidConnection fires continuously while
  // dragging (for handle hover-styling), so we can't toast from inside it — we
  // capture the drag's source on start, then resolve what was actually under
  // the pointer on release (onConnectEnd fires for every outcome: valid drop,
  // invalid drop, or cancel onto empty canvas) and only toast for a confirmed
  // rejected condition-in drop.
  const connectionStartRef = useRef<{ nodeId: string | null; handleId: string | null }>({ nodeId: null, handleId: null })

  const onConnectStart = useCallback((_event: unknown, params: { nodeId: string | null; handleId: string | null }) => {
    connectionStartRef.current = { nodeId: params.nodeId, handleId: params.handleId }
  }, [])

  const onConnectEnd = useCallback(
    (event: MouseEvent | TouchEvent) => {
      const { nodeId: sourceId, handleId: sourceHandleId } = connectionStartRef.current
      connectionStartRef.current = { nodeId: null, handleId: null }

      const target = event.target as HTMLElement | null
      const handleEl = target?.closest?.('.react-flow__handle') as HTMLElement | null
      if (!handleEl || !handleEl.classList.contains('target')) return
      const targetHandleId = handleEl.getAttribute('data-handleid')
      const sourceIsSensor = !!sourceId && sensorBlocks.some((b) => b.id === sourceId)

      if (targetHandleId === 'condition-in') {
        if (sourceHandleId === 'prediction-out' || sourceIsSensor) return
        const sourceIsSwitch = !!sourceId && switchBlocks.some((b) => b.id === sourceId)
        addToast(
          sourceIsSwitch
            ? '❌ Switches can’t plug into an IF block, try a Sensor instead!'
            : '❌ Only a Sensor (or a trained Model) can plug into an IF block!',
          'warn'
        )
        return
      }

      if (targetHandleId && SENSOR_BLOCKED_HANDLES[targetHandleId] && sourceIsSensor) {
        addToast(`❌ Sensors can’t plug straight into ${SENSOR_BLOCKED_HANDLES[targetHandleId]} — wire it through an IF block first!`, 'warn')
      }
    },
    [sensorBlocks, switchBlocks, addToast]
  )

  // Delete selected nodes — dispatch to each block's owning store
  const onNodesDelete = useCallback(
    (deleted: Node[]) => {
      for (const node of deleted) {
        switch (node.type) {
          case 'labelled': removeLabelledBlock(node.id); break
          case 'unlabelled': removeUnlabelledBlock(node.id); break
          case 'model': removeModelBlock(node.id); break
          case 'rl-gridworld': removeRLBlock(node.id); break
          case 'door': removeDoorBlock(node.id); break
          case 'bulb': removeBulbBlock(node.id); break
          case 'sensor': removeSensorBlock(node.id); break
          case 'condition': removeConditionBlock(node.id); break
          case 'switch': removeSwitchBlock(node.id); break
          case 'logic': removeLogicBlock(node.id); break
          case 'fan': removeFanBlock(node.id); break
          case 'alarm': removeAlarmBlock(node.id); break
          case 'ac': removeACBlock(node.id); break
          case 'phoneunlock': removePhoneUnlockBlock(node.id); break
          case 'display': removeDisplayBlock(node.id); break
          case 'bin': removeBinBlock(node.id); break
          case 'timer': removeTimerBlock(node.id); break
          case 'text': removeTextBlock(node.id); break
          case 'image': removeImageBlock(node.id); break
        }
        if (node.id === selectedBlockId) clearSelectedBlock()
      }
      evaluateGraph()
    },
    [
      removeLabelledBlock, removeUnlabelledBlock, removeModelBlock, removeRLBlock, removeDoorBlock, removeBulbBlock,
      removeSensorBlock, removeConditionBlock, removeSwitchBlock, removeLogicBlock, removeFanBlock, removeAlarmBlock,
      removeACBlock, removePhoneUnlockBlock, removeDisplayBlock, removeBinBlock, removeTimerBlock, removeTextBlock, removeImageBlock, evaluateGraph, selectedBlockId, clearSelectedBlock,
    ]
  )

  // Delete selected (or cascaded) edges — unlink the corresponding block reference
  const onEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      for (const edge of deleted) {
        const { target, targetHandle, type } = edge
        if (targetHandle === 'in') {
          const current = modelBlocks.find((b) => b.id === target)
          if (current?.trainedModelId) {
            // Model already trained — keep the trained artifact, just drop the live link.
            updateModelBlock(target, { linkedBlockId: null })
          } else {
            updateModelBlock(target, { linkedBlockId: null, status: 'idle', trainedModelId: null, trainedLinkedBlockId: null, testStatus: 'idle', testResults: null })
          }
        } else if (targetHandle === 'test-in') {
          updateModelBlock(target, { testLinkedBlockId: null, testStatus: 'idle', testResults: null })
        } else if (targetHandle === 'live-in') {
          updateModelBlock(target, { liveLinkedSensorId: null, liveResult: null })
        } else if (targetHandle === 'condition-in') {
          if (type === 'workflow') {
            updateConditionBlock(target, { linkedModelId: null, currentOutput: null })
          } else {
            updateConditionBlock(target, { linkedSensorId: null, currentOutput: null })
          }
        } else if (targetHandle === 'logic-in-1') {
          // Read fresh state, not the closure-captured `logicBlocks` — if both of a
          // 2-input gate's edges are deleted in the same batch, the stale array would
          // resurrect whichever input this branch didn't touch.
          const block = useRuleStore.getState().logicBlocks.find((b) => b.id === target)
          if (block) {
            const ids = [...block.linkedInputIds]
            ids[0] = null
            updateLogicBlock(target, { linkedInputIds: ids, currentOutput: null })
          }
        } else if (targetHandle === 'logic-in-2') {
          const block = useRuleStore.getState().logicBlocks.find((b) => b.id === target)
          if (block) {
            const ids = [...block.linkedInputIds]
            ids[1] = null
            updateLogicBlock(target, { linkedInputIds: ids, currentOutput: null })
          }
        } else if (targetHandle === 'logic-in') {
          updateLogicBlock(target, { linkedInputIds: [null], currentOutput: null })
        } else if (targetHandle === 'fan-in') {
          updateFanBlock(target, { linkedRuleBlockId: null, isOn: false })
        } else if (targetHandle === 'alarm-in') {
          updateAlarmBlock(target, { linkedRuleBlockId: null, isOn: false })
        } else if (targetHandle === 'ac-in') {
          updateACBlock(target, { linkedRuleBlockId: null, isOn: false })
        } else if (targetHandle === 'phoneunlock-in') {
          updatePhoneUnlockBlock(target, { linkedRuleBlockId: null, isOn: false })
        } else if (targetHandle === 'display-in') {
          updateDisplayBlock(target, { linkedRuleBlockId: null, isOn: false })
        } else if (targetHandle === 'bin-in') {
          updateBinBlock(target, { linkedRuleBlockId: null, isOn: false })
        } else if (targetHandle === 'timer-in') {
          updateTimerBlock(target, { linkedRuleBlockId: null, isRunning: false, remainingSeconds: 0, currentOutput: null, lastTriggerInput: null })
        } else if (targetHandle === 'door-in') {
          updateDoorBlock(target, { linkedRuleBlockId: null, isOpen: false })
        } else if (targetHandle === 'bulb-in') {
          updateBulbBlock(target, { linkedRuleBlockId: null, isOn: false })
        }
      }
      evaluateGraph()
    },
    [
      modelBlocks, updateModelBlock, updateConditionBlock, updateLogicBlock, updateFanBlock,
      updateAlarmBlock, updateACBlock, updatePhoneUnlockBlock, updateDisplayBlock, updateBinBlock, updateTimerBlock, updateDoorBlock, updateBulbBlock, evaluateGraph,
    ]
  )

  // Hold Space for a temporary "open hand" pan cursor (standard Figma/Photoshop behavior)
  const [isSpacePressed, setIsSpacePressed] = useState(false)

  // A one-finger drag on empty canvas should pan — the universal touch-canvas
  // convention — rather than draw a rubber-band selection box, which is what the
  // Select tool does for a mouse. Decide by the pointer actually in use, not by
  // whether the device supports touch: touchscreen laptops report touch support
  // (maxTouchPoints > 0) but are mostly driven by a mouse/touchpad, and treating
  // them as touch-only made box selection impossible there.
  const [isTouchInput, setIsTouchInput] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches
  )
  useEffect(() => {
    // pointermove lets a hovering mouse switch back to selection mode before the press.
    const onPointer = (e: PointerEvent) => setIsTouchInput(e.pointerType === 'touch')
    window.addEventListener('pointerdown', onPointer, true)
    window.addEventListener('pointermove', onPointer, true)
    return () => {
      window.removeEventListener('pointerdown', onPointer, true)
      window.removeEventListener('pointermove', onPointer, true)
    }
  }, [])

  // Drag-to-draw a text box while the Text tool is active. A simple click
  // (no meaningful drag distance) falls back to placing a default-size box.
  const textDragRef = useRef<{ startX: number; startY: number } | null>(null)
  const [textDragRect, setTextDragRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null)

  const onTextToolMouseDown = useCallback(
    (event: React.PointerEvent) => {
      if (canvasTool !== 'text' || isSpacePressed || event.button !== 0 || !canvasRef.current) return

      const bounds = canvasRef.current.getBoundingClientRect()
      const startX = event.clientX - bounds.left
      const startY = event.clientY - bounds.top
      textDragRef.current = { startX, startY }
      setTextDragRect({ x: startX, y: startY, width: 0, height: 0 })

      const handlePointerMove = (e: PointerEvent) => {
        if (!textDragRef.current) return
        const x = e.clientX - bounds.left
        const y = e.clientY - bounds.top
        const { startX: sx, startY: sy } = textDragRef.current
        setTextDragRect({
          x: Math.min(sx, x),
          y: Math.min(sy, y),
          width: Math.abs(x - sx),
          height: Math.abs(y - sy),
        })
      }

      const handlePointerUp = (e: PointerEvent) => {
        window.removeEventListener('pointermove', handlePointerMove)
        window.removeEventListener('pointerup', handlePointerUp)

        const dragInfo = textDragRef.current
        textDragRef.current = null
        setTextDragRect(null)
        if (!dragInfo || !rfInstanceRef.current) return

        const endX = e.clientX - bounds.left
        const endY = e.clientY - bounds.top
        const dragDistance = Math.hypot(endX - dragInfo.startX, endY - dragInfo.startY)

        if (dragDistance < 4) {
          const pos = rfInstanceRef.current.screenToFlowPosition({ x: e.clientX, y: e.clientY })
          addTextBlock(pos)
        } else {
          const topLeftScreen = {
            x: bounds.left + Math.min(dragInfo.startX, endX),
            y: bounds.top + Math.min(dragInfo.startY, endY),
          }
          const bottomRightScreen = {
            x: bounds.left + Math.max(dragInfo.startX, endX),
            y: bounds.top + Math.max(dragInfo.startY, endY),
          }
          const topLeftFlow = rfInstanceRef.current.screenToFlowPosition(topLeftScreen)
          const bottomRightFlow = rfInstanceRef.current.screenToFlowPosition(bottomRightScreen)
          const width = Math.max(60, bottomRightFlow.x - topLeftFlow.x)
          const height = Math.max(24, bottomRightFlow.y - topLeftFlow.y)
          addTextBlock(topLeftFlow, { width, height })
        }
        setCanvasTool('select')
      }

      window.addEventListener('pointermove', handlePointerMove)
      window.addEventListener('pointerup', handlePointerUp)
    },
    [canvasTool, isSpacePressed, addTextBlock, setCanvasTool]
  )

  // Tick running timer blocks once per second
  useEffect(() => {
    const interval = setInterval(() => tickTimers(), 1000)
    return () => clearInterval(interval)
  }, [tickTimers])

  // Double-click a block (Select tool) to open its Properties panel
  const onNodeDoubleClick = useCallback((_: React.MouseEvent, node: Node) => {
    if (canvasTool !== 'select' || !node.type || !INSPECTABLE_TYPES.has(node.type)) return
    setSelectedBlock(node.id, node.type as InspectableType)
  }, [canvasTool, setSelectedBlock])

  // Chrome doesn't reliably turn a finger double-tap into dblclick on blocks,
  // so detect it from taps too — double-click/double-tap stays the only way in.
  const nodeDoubleTapRef = useRef(createDoubleTapDetector())
  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    const pointerType = (event.nativeEvent as PointerEvent).pointerType || (isTouchInput ? 'touch' : 'mouse')
    if (nodeDoubleTapRef.current(pointerType, node.id, event.clientX, event.clientY)) {
      onNodeDoubleClick(event, node)
    }
  }, [isTouchInput, onNodeDoubleClick])

  // Keyboard shortcuts: H = hand/pan tool, V = selection tool, T = text tool, Escape = back to selection tool + close Properties
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      if (e.key === 'h' || e.key === 'H') {
        setCanvasTool('pan')
      } else if (e.key === 'v' || e.key === 'V') {
        setCanvasTool('select')
      } else if (e.key === 't' || e.key === 'T') {
        setCanvasTool('text')
      } else if (e.key === 'Escape') {
        setCanvasTool('select')
        clearSelectedBlock()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setCanvasTool, clearSelectedBlock])

  // Paste an image from the OS clipboard (Ctrl+V, Figma-style) straight onto
  // the canvas — e.g. a cropped screenshot of a question copied from a PDF.
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return

      const items = e.clipboardData?.items
      const imageItem = items && Array.from(items).find((item) => item.type.startsWith('image/'))
      if (!imageItem) return
      const file = imageItem.getAsFile()
      if (!file) return
      e.preventDefault()

      ;(async () => {
        // Cap the stored size — clipboard screenshots are often large
        // uncompressed PNGs, and pasted images are saved with the project.
        let shrunk
        try {
          shrunk = await downscaleImage(file, CANVAS_IMAGE_MAX_DIM, 0.8)
        } catch {
          return
        }
        const { dataUrl, width, height } = shrunk

        if (!canvasRef.current || !rfInstanceRef.current) return
        const bounds = canvasRef.current.getBoundingClientRect()
        const jitter = () => (Math.random() - 0.5) * 60
        const centerPos = rfInstanceRef.current.screenToFlowPosition({
          x: bounds.left + bounds.width / 2 + jitter(),
          y: bounds.top + bounds.height / 2 + jitter(),
        })
        const id = addImageBlock(dataUrl, { width, height }, centerPos)
        flashBlock(id)
      })()
    }
    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [addImageBlock, flashBlock])

  // Hold Space for a temporary "open hand" pan cursor (standard Figma/Photoshop behavior)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      e.preventDefault()
      setIsSpacePressed(true)
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setIsSpacePressed(false)
    }
    const handleBlur = () => setIsSpacePressed(false)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleBlur)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleBlur)
    }
  }, [])

  return (
    <div
      ref={(el) => { setCanvasDropRef(el); (canvasRef as React.MutableRefObject<HTMLDivElement | null>).current = el }}
      data-tour="canvas"
      data-canvas-tool={canvasTool}
      data-space-pressed={isSpacePressed}
      className={`relative w-full h-full overflow-hidden ${
        canvasTool === 'pan' ? 'cursor-grab' : canvasTool === 'text' && !isSpacePressed ? 'cursor-crosshair' : ''
      }`}
      style={{
        width: '100%',
        height: '100%',
        boxShadow: isModelDragOver ? '0 0 0 2px rgba(139,92,246,0.6), inset 0 0 40px rgba(139,92,246,0.08)' : undefined,
        transition: 'box-shadow 0.15s ease',
      }}
      onPointerDown={(e) => {
        if (isDraggingRef.current) { e.stopPropagation(); return }
        onTextToolMouseDown(e)
      }}
    >
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onConnectStart={onConnectStart}
        onConnectEnd={onConnectEnd}
        onNodesDelete={onNodesDelete}
        onEdgesDelete={onEdgesDelete}
        onSelectionChange={({ nodes }: OnSelectionChangeParams) =>
          setCanvasSelection(nodes.map((n) => ({ id: n.id, type: n.type ?? '' })))
        }
        onNodeDoubleClick={onNodeDoubleClick}
        onNodeClick={onNodeClick}
        onPaneClick={clearSelectedBlock}
        zoomOnDoubleClick={false}
        onInit={(instance) => { rfInstanceRef.current = instance }}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        connectionLineStyle={{ stroke: '#8B5CF6', strokeWidth: 2, strokeDasharray: '5 5' }}
        fitView
        // Cap the auto-fit: with only one or two blocks it zoomed to 200%, filling a Chromebook screen
        fitViewOptions={{ padding: 0.2, maxZoom: 1 }}
        minZoom={0.25}
        maxZoom={2}
        // Chromebook touchpads send two-finger scroll as plain wheel events —
        // pan with them; pinch arrives as Ctrl+wheel, which still zooms.
        panOnScroll
        zoomOnScroll={false}
        zoomOnPinch
        connectionRadius={30}
        panOnDrag={
          canvasTool === 'pan' || isSpacePressed || (isTouchInput && canvasTool === 'select')
            ? true
            : canvasTool === 'text'
            ? false
            : [1, 2]
        }
        selectionOnDrag={canvasTool === 'select' && !isSpacePressed && !isTouchInput}
        selectionMode={SelectionMode.Partial}
        nodesDraggable={canvasInteractive && canvasTool === 'select' && !isSpacePressed}
        nodesConnectable={canvasInteractive}
        elementsSelectable={canvasInteractive && canvasTool !== 'pan'}
        deleteKeyCode={['Delete', 'Backspace']}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} color="rgba(255,255,255,0.18)" gap={24} size={1.5} />
        {/* No lock button — a stray tap on it froze the whole canvas for kids. */}
        <Controls
          position="bottom-left"
          showInteractive={false}
          showFitView={false}
          className="!bg-white/10 !border-white/10 !rounded-xl !bottom-4 transition-[left] duration-200 ease-out"
          // Sit just right of the Data Bank, which is left-4 + its resizable width.
          style={{ left: leftPanelCollapsed ? '4.5rem' : dataBankWidth + 32 }}
        >
          <FitToFreeSpaceButton canvasRef={canvasRef} />
        </Controls>
        <CanvasPaletteDropHandler canvasRef={canvasRef} />
        <KeepBlocksClearOfSettings canvasRef={canvasRef} />
        <RevealOnRequest canvasRef={canvasRef} />
        <ViewportPerWorkspace />
      </ReactFlow>
      {textDragRect && (
        <div
          className="absolute pointer-events-none z-50 rounded"
          style={{
            left: textDragRect.x,
            top: textDragRect.y,
            width: textDragRect.width,
            height: textDragRect.height,
            border: '2px dashed #8B5CF6',
            background: 'rgba(139,92,246,0.1)',
          }}
        />
      )}
      {flashRect && (
        <div
          key={justAddedBlockId}
          className="absolute pointer-events-none z-40 rounded-lg animate-node-flash"
          style={{ left: flashRect.left, top: flashRect.top, width: flashRect.width, height: flashRect.height }}
        />
      )}
    </div>
  )
}
