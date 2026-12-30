'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core'
import TopNav from '@/components/layout/TopNav'
import CurriculumPanel from '@/components/learn/CurriculumPanel'
import DataBank from '@/components/data-bank/DataBank'
import DataItemCard from '@/components/data-bank/DataItemCard'
const DatasetCanvas = dynamic(() => import('@/components/canvas/DatasetCanvas'), { ssr: false })
import CanvasToolbar from '@/components/canvas/CanvasToolbar'
import CanvasNameChip from '@/components/canvas/CanvasNameChip'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import BlockInspector from '@/components/inspector/BlockInspector'
import ModelInspector from '@/components/inspector/ModelInspector'
import RLInspector from '@/components/inspector/RLInspector'
import SensorInspector from '@/components/inspector/SensorInspector'
import ConditionInspector from '@/components/inspector/ConditionInspector'
import LogicInspector from '@/components/inspector/LogicInspector'
import TimerInspector from '@/components/inspector/TimerInspector'
import BadgeToast from '@/components/gamification/BadgeToast'
import EducationalOverlay from '@/components/feedback/EducationalOverlay'
import TourOverlay from '@/components/tour/TourOverlay'
import WelcomeCard from '@/components/tour/WelcomeCard'
import MissionsPanel from '@/components/missions/MissionsPanel'
import GettingStartedChecklist, { WelcomeVideoModal } from '@/components/onboarding/GettingStartedChecklist'
import FinishCard from '@/components/tour/FinishCard'
import MissionCard from '@/components/missions/MissionCard'
import RestoreBlocksPill from '@/components/missions/RestoreBlocksPill'
import MilestoneCelebration from '@/components/missions/MilestoneCelebration'
import TrophyCase from '@/components/missions/TrophyCase'
import TestResultsModal from '@/components/inspector/TestResultsModal'
import ClusterResultsModal from '@/components/inspector/ClusterResultsModal'
import LabellingModal from '@/components/inspector/LabellingModal'
import GlowButton from '@/components/ui/GlowButton'
import { useDatasetStore } from '@/store/useDatasetStore'
import { useUIStore } from '@/store/useUIStore'
import { useModelStore } from '@/store/useModelStore'
import { useRLStore } from '@/store/useRLStore'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useRuleStore } from '@/store/useRuleStore'
import { useCanvasStore } from '@/store/useCanvasStore'
import { useDragFromBank } from '@/hooks/useDragFromBank'
import type { SaveResult } from '@/store/persistence'
import { loadProject, scheduleSave, startSaving, storageMode } from '@/lib/storage/projectStorage'
import { setCanvasBackupFromStorage } from '@/lib/canvas/canvasBackup'
import { useCurriculumStore } from '@/store/useCurriculumStore'
import { useWorkspaceStore, PLAYGROUND } from '@/store/useWorkspaceStore'
import { useTourStore } from '@/store/useTourStore'
import { useMissionStore } from '@/store/useMissionStore'
import { takeBookChapter } from '@/lib/curriculum/bookLink'
import { skipContents } from '@/lib/curriculum/contents'
import { reconcileWorkspace, startWorkspaceSync, workspaceForCard, workspaceHasBlocks } from '@/lib/canvas/workspaces'

function PropertiesIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="6" x2="20" y2="6" />
      <circle cx="15" cy="6" r="2" fill="currentColor" stroke="none" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <circle cx="9" cy="12" r="2" fill="currentColor" stroke="none" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="17" cy="18" r="2" fill="currentColor" stroke="none" />
    </svg>
  )
}

function PanelToggleIcon({ side }: { side: 'left' | 'right' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      {side === 'left' ? (
        <>
          <rect x="3" y="4" width="6.5" height="16" rx="2.5" fill="currentColor" fillOpacity="0.45" stroke="none" />
          <line x1="9.5" y1="4" x2="9.5" y2="20" />
        </>
      ) : (
        <>
          <rect x="14.5" y="4" width="6.5" height="16" rx="2.5" fill="currentColor" fillOpacity="0.45" stroke="none" />
          <line x1="14.5" y1="4" x2="14.5" y2="20" />
        </>
      )}
    </svg>
  )
}


export default function DatasetBuilderPage() {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
  )
  const { activeItem, activeTrainedModel, activeSavedDataset, activePaletteBlock, handleDragStart, handleDragEnd, selectionCount } = useDragFromBank()

  const bankItems = useDatasetStore((s) => s.bankItems)
  const labelledBlocks = useDatasetStore((s) => s.labelledBlocks)
  const unlabelledBlocks = useDatasetStore((s) => s.unlabelledBlocks)
  const splitConfig = useDatasetStore((s) => s.splitConfig)
  const currentDatasetName = useDatasetStore((s) => s.currentDatasetName)
  const savedDatasets = useDatasetStore((s) => s.savedDatasets)
  const earnedBadges = useUIStore((s) => s.earnedBadges)
  const addToast = useUIStore((s) => s.addToast)
  const selectedBlockId = useUIStore((s) => s.selectedBlockId)
  const selectedBlockType = useUIStore((s) => s.selectedBlockType)
  const clearSelectedBlock = useUIStore((s) => s.clearSelectedBlock)
  const leftPanelCollapsed = useUIStore((s) => s.leftPanelCollapsed)
  const dataBankWidth = useUIStore((s) => s.dataBankWidth)
  const setDataBankWidth = useUIStore((s) => s.setDataBankWidth)
  const curriculumCollapsed = useUIStore((s) => s.curriculumCollapsed)
  const toggleLeftPanel = useUIStore((s) => s.toggleLeftPanel)
  const hasAutoCollapsedForCompactView = useUIStore((s) => s.hasAutoCollapsedForCompactView)
  const setHasAutoCollapsedForCompactView = useUIStore((s) => s.setHasAutoCollapsedForCompactView)

  const toggleCurriculumPanel = useUIStore((s) => s.toggleCurriculumPanel)
  const { panelWidth, setPanelWidth } = useCurriculumStore()
  // The lesson is read big first (the tour and missions point at the side column, so never while they run).
  const lessonBig = useUIStore((s) => s.lessonBig)
  const tourActive = useTourStore((s) => s.status === 'active')
  const missionActive = useMissionStore((s) => !!s.activeId)
  const showBigLesson = lessonBig && !curriculumCollapsed && !tourActive && !missionActive
  // The reader grows out of the side column and shrinks back into it, so kids see where the lesson goes.
  const curriculumColumnRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  /** Where the side column is, as a zoom of the full screen (x/y + scale, which always animate smoothly). */
  const columnZoom = () => {
    const r = curriculumColumnRef.current?.getBoundingClientRect()
    if (!r || !r.width || typeof window === 'undefined') return { x: 0, y: 0, scaleX: 1, scaleY: 1 }
    return { x: r.left, y: r.top, scaleX: r.width / window.innerWidth, scaleY: r.height / window.innerHeight }
  }
  const modelBlocks = useModelStore((s) => s.modelBlocks)
  const trainedModels = useModelStore((s) => s.trainedModels)
  const rlBlocks = useRLStore((s) => s.rlBlocks)
  const doorBlocks = useWorkflowStore((s) => s.doorBlocks)
  const bulbBlocks = useWorkflowStore((s) => s.bulbBlocks)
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
  const textBlocks = useCanvasStore((s) => s.textBlocks)
  const imageBlocks = useCanvasStore((s) => s.imageBlocks)
  const workspaceId = useWorkspaceStore((s) => s.activeId)

  // Load the saved project on mount (IndexedDB, see src/lib/storage/projectStorage.ts). Loading is async:
  // saving stays off until it has finished, so an empty page can never overwrite the kid's work.
  const hydrated = useRef(false)
  const [workspacesReady, setWorkspacesReady] = useState(false)
  // Dev only: editing a store file hot-reloads it as a brand-new, EMPTY store while this page stays
  // mounted, and the save below would then write that empty state over everyone's saved work.
  // When a store object changes, load the saved data into it again instead. (Never happens in prod.)
  const storeSet = [useDatasetStore, useModelStore, useRuleStore, useWorkflowStore, useRLStore, useCanvasStore, useUIStore]
  const storesRef = useRef(storeSet)
  const storeGen = useRef(0)
  if (storesRef.current.some((s, i) => s !== storeSet[i])) {
    storesRef.current = storeSet
    storeGen.current += 1
    hydrated.current = false
  }
  useEffect(() => {
    if (hydrated.current) return
    hydrated.current = true
    // No cancelling on unmount: React's dev double-mount would cancel the only load (hydrated stops a second one).
    void loadProject().then((loaded) => {
      const saved = loaded.project
      if (saved) {
        useDatasetStore.setState({
          bankItems: saved.bankItems,
          labelledBlocks: saved.labelledBlocks,
          unlabelledBlocks: saved.unlabelledBlocks,
          splitConfig: saved.splitConfig,
          currentDatasetName: saved.currentDatasetName ?? 'My Dataset',
          savedDatasets: saved.savedDatasets ?? [],
        })
        useUIStore.setState({ earnedBadges: saved.earnedBadges })
        useModelStore.setState({
          modelBlocks: saved.modelBlocks ?? [],
          trainedModels: saved.trainedModels ?? [],
        })
        if (saved.rlBlocks) {
          useRLStore.setState({ rlBlocks: saved.rlBlocks })
        }
        if (saved.doorBlocks) {
          useWorkflowStore.setState({ doorBlocks: saved.doorBlocks })
        }
        if (saved.bulbBlocks) {
          useWorkflowStore.setState({ bulbBlocks: saved.bulbBlocks })
        }
        if (saved.sensorBlocks) {
          useRuleStore.setState({ sensorBlocks: saved.sensorBlocks })
        }
        if (saved.conditionBlocks) {
          useRuleStore.setState({ conditionBlocks: saved.conditionBlocks })
        }
        if (saved.switchBlocks) {
          useRuleStore.setState({ switchBlocks: saved.switchBlocks })
        }
        if (saved.logicBlocks) {
          useRuleStore.setState({ logicBlocks: saved.logicBlocks })
        }
        if (saved.fanBlocks) {
          useRuleStore.setState({ fanBlocks: saved.fanBlocks })
        }
        if (saved.alarmBlocks) {
          useRuleStore.setState({ alarmBlocks: saved.alarmBlocks })
        }
        if (saved.acBlocks) {
          useRuleStore.setState({ acBlocks: saved.acBlocks })
        }
        if (saved.phoneUnlockBlocks) {
          useRuleStore.setState({ phoneUnlockBlocks: saved.phoneUnlockBlocks })
        }
        if (saved.displayBlocks) {
          useRuleStore.setState({ displayBlocks: saved.displayBlocks })
        }
        if (saved.binBlocks) {
          useRuleStore.setState({ binBlocks: saved.binBlocks })
        }
        if (saved.timerBlocks) {
          useRuleStore.setState({ timerBlocks: saved.timerBlocks })
        }
        if (saved.textBlocks || saved.imageBlocks) {
          useCanvasStore.setState({ textBlocks: saved.textBlocks ?? [], imageBlocks: saved.imageBlocks ?? [] })
        }
      }
      if (loaded.workspaces) useWorkspaceStore.setState(loaded.workspaces)
      setCanvasBackupFromStorage(loaded.backup)
      reconcileWorkspace(saved?.workspaceId)
      startSaving(handleSaveResult)
      setWorkspacesReady(true)
      if (storageMode() === 'off') {
        addToast("⚠️ We couldn't open your saved work just now. Please refresh the page (your work is safe).", 'warn')
      }
    })
    // First-visit welcome is now the Getting Started WelcomeCard (driven by useTourStore).
    // Re-runs only when a store was hot-reloaded (see storeGen above).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeGen.current])

  // Each Lab / Challenge card has its own canvas: swap it whenever the card changes (once the saved one is loaded).
  useEffect(() => {
    if (!workspacesReady) return
    return startWorkspaceSync()
  }, [workspacesReady])

  // Opened from a QR code in the book (see the effect below the compact-view one).
  const bookChapter = useRef<string | null>(null)

  // On opening the app: a lab the kid has already started (Let's do it, or blocks on its canvas) opens on its
  // canvas, anything else opens big to read. After that, Next / Prev decide (see CurriculumPanel).
  useEffect(() => {
    if (!workspacesReady) return
    const { currentModuleId: m, currentStepIndex: i } = useCurriculumStore.getState()
    const id = workspaceForCard(m, i)
    const started = id !== PLAYGROUND && (!!useWorkspaceStore.getState().started[id] || workspaceHasBlocks(id))
    useUIStore.getState().setLessonBig(!started || !!bookChapter.current)
  }, [workspacesReady])

  // On a tablet-width window, start with the Curriculum sidebar tucked away
  // (it already collapses to a 48px icon strip) so the canvas has room —
  // only ever done once per browser, so a returning user's own choice is
  // never fought after that first time.
  useEffect(() => {
    if (hasAutoCollapsedForCompactView) return
    setHasAutoCollapsedForCompactView()
    if (window.innerWidth < 900 && !curriculumCollapsed) {
      toggleCurriculumPanel()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A QR code in the book opens its chapter on card 1, big to read. After the effect above, because on a
  // phone that one collapses the curriculum. An unfinished tour or mission ends: both hide the reader.
  useEffect(() => {
    bookChapter.current ??= takeBookChapter()
    if (!bookChapter.current) return
    if (useTourStore.getState().status === 'active') useTourStore.getState().skipTour()
    if (useMissionStore.getState().activeId) useMissionStore.getState().quit()
    skipContents()
    useCurriculumStore.getState().openModule(bookChapter.current, 0)
    useUIStore.setState({ curriculumCollapsed: false, lessonBig: true })
  }, [])

  // On a Chromebook-width window, opening Properties alongside the expanded
  // Curriculum + Data Bank leaves almost no canvas — tuck the Curriculum away
  // when the inspector opens (only on the open transition, so a kid who
  // re-expands it while Properties stays open isn't fought).
  const hadSelectedBlockRef = useRef(false)
  useEffect(() => {
    const hasSelected = !!selectedBlockId
    if (hasSelected && !hadSelectedBlockRef.current && window.innerWidth < 1100 && !curriculumCollapsed) {
      toggleCurriculumPanel()
    }
    hadSelectedBlockRef.current = hasSelected
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBlockId])

  // Icon-only toolbar when the gap between the side panels is too narrow for
  // the labelled one — otherwise it wraps onto 2–3 rows over the canvas.
  const toolbarSlotRef = useRef<HTMLDivElement>(null)
  const [toolbarCompact, setToolbarCompact] = useState(false)
  useEffect(() => {
    const el = toolbarSlotRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setToolbarCompact(entry.contentRect.width < 640))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Panel widths are only clamped against the viewport while actively being
  // dragged — also re-clamp on window resize so a width picked on a wider
  // screen (or restored from a previous session) never leaves a Chromebook/
  // iPad-width window with an overflowing panel.
  useEffect(() => {
    function clampPanelWidths() {
      const maxW = Math.min(380, Math.floor(window.innerWidth * 0.32))
      const clampedPanel = Math.max(200, Math.min(maxW, panelWidth))
      if (clampedPanel !== panelWidth) setPanelWidth(clampedPanel)
      const clampedBank = Math.max(180, Math.min(maxW, dataBankWidth))
      if (clampedBank !== dataBankWidth) setDataBankWidth(clampedBank)
    }
    // Also on load: a saved (or default) width may not fit this screen.
    clampPanelWidths()
    window.addEventListener('resize', clampPanelWidths)
    return () => window.removeEventListener('resize', clampPanelWidths)
  }, [panelWidth, dataBankWidth, setPanelWidth, setDataBankWidth])

  // Tracks whether we've already warned about the *current* run of save failures,
  // so a kid editing while out of space gets one toast, not one every save.
  const hasWarnedSaveFailureRef = useRef(false)
  const handleSaveResult = (result: SaveResult) => {
    if (result.ok) {
      hasWarnedSaveFailureRef.current = false
    } else if (!hasWarnedSaveFailureRef.current) {
      hasWarnedSaveFailureRef.current = true
      useUIStore.getState().addToast(
        result.quotaExceeded
          ? "⚠️ There's no room left to save your project! Delete some pictures or old saved datasets in the Data Bank."
          : "⚠️ We couldn't save your work just now. Try refreshing, or check your browser's storage settings.",
        'warn'
      )
    }
  }
  // Save on every change (scheduleSave waits until changes pause, so typing doesn't save per keystroke).
  useEffect(() => {
    if (!workspacesReady) return
    scheduleSave({
      bankItems,
      labelledBlocks,
      unlabelledBlocks,
      splitConfig,
      earnedBadges,
      currentDatasetName,
      savedDatasets,
      modelBlocks,
      trainedModels,
      rlBlocks,
      doorBlocks,
      bulbBlocks,
      sensorBlocks,
      conditionBlocks,
      switchBlocks,
      logicBlocks,
      fanBlocks,
      alarmBlocks,
      acBlocks,
      phoneUnlockBlocks,
      displayBlocks,
      binBlocks,
      timerBlocks,
      textBlocks,
      imageBlocks,
      workspaceId,
    })
  }, [workspacesReady, bankItems, labelledBlocks, unlabelledBlocks, splitConfig, earnedBadges, currentDatasetName, savedDatasets, modelBlocks, trainedModels, rlBlocks, doorBlocks, bulbBlocks, sensorBlocks, conditionBlocks, switchBlocks, logicBlocks, fanBlocks, alarmBlocks, acBlocks, phoneUnlockBlocks, displayBlocks, binBlocks, timerBlocks, textBlocks, imageBlocks, workspaceId])

  // Clear selection if its block was deleted (e.g. via the node's own × button),
  // so the right panel falls back to the Getting Started view instead of going blank.
  useEffect(() => {
    if (!selectedBlockId) return
    const exists = (() => {
      switch (selectedBlockType) {
        case 'labelled': return labelledBlocks.some((b) => b.id === selectedBlockId)
        case 'unlabelled': return unlabelledBlocks.some((b) => b.id === selectedBlockId)
        case 'model': return modelBlocks.some((b) => b.id === selectedBlockId)
        case 'rl-gridworld': return rlBlocks.some((b) => b.id === selectedBlockId)
        case 'sensor': return sensorBlocks.some((b) => b.id === selectedBlockId)
        case 'condition': return conditionBlocks.some((b) => b.id === selectedBlockId)
        case 'timer': return timerBlocks.some((b) => b.id === selectedBlockId)
        case 'switch': return switchBlocks.some((b) => b.id === selectedBlockId)
        case 'logic': return logicBlocks.some((b) => b.id === selectedBlockId)
        case 'fan': return fanBlocks.some((b) => b.id === selectedBlockId)
        case 'alarm': return alarmBlocks.some((b) => b.id === selectedBlockId)
        case 'ac': return acBlocks.some((b) => b.id === selectedBlockId)
        case 'phoneunlock': return phoneUnlockBlocks.some((b) => b.id === selectedBlockId)
        case 'display': return displayBlocks.some((b) => b.id === selectedBlockId)
        case 'bin': return binBlocks.some((b) => b.id === selectedBlockId)
        case 'door': return doorBlocks.some((b) => b.id === selectedBlockId)
        case 'bulb': return bulbBlocks.some((b) => b.id === selectedBlockId)
        default: return false
      }
    })()
    if (!exists) clearSelectedBlock()
  }, [selectedBlockId, selectedBlockType, labelledBlocks, unlabelledBlocks, modelBlocks, rlBlocks, sensorBlocks, conditionBlocks, timerBlocks, switchBlocks, logicBlocks, fanBlocks, alarmBlocks, acBlocks, phoneUnlockBlocks, displayBlocks, binBlocks, doorBlocks, bulbBlocks, clearSelectedBlock])

  // Check data-scientist badge
  useEffect(() => {
    const { bankItems: bi, labelledBlocks: lb, validationResult, splitConfig: sc } = useDatasetStore.getState()
    const hasItems = bi.length > 0
    const hasLabelledItems = lb.some((b) => b.labels.some((l) => l.itemIds.length > 0))
    const validated = !!validationResult?.passed
    const splitCustomized = sc.trainPercent !== 70 || sc.testPercent !== 20
    if (hasItems && hasLabelledItems && validated && splitCustomized) {
      useUIStore.getState().earnBadge('data-scientist')
    }
  }, [bankItems, labelledBlocks, splitConfig])

  function handleResizeStart(e: React.PointerEvent) {
    e.preventDefault()
    const startX = e.clientX
    const startWidth = panelWidth
    function onMove(ev: PointerEvent) {
      const maxW = Math.min(380, Math.floor(window.innerWidth * 0.32))
      const next = Math.max(200, Math.min(maxW, startWidth + ev.clientX - startX))
      setPanelWidth(next)
    }
    function onUp() {
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerup', onUp)
    }
    document.addEventListener('pointermove', onMove)
    document.addEventListener('pointerup', onUp)
  }

  function handleDataBankResizeStart(e: React.PointerEvent) {
    e.preventDefault()
    const startX = e.clientX
    const startWidth = dataBankWidth
    function onMove(ev: PointerEvent) {
      const maxW = Math.min(380, Math.floor(window.innerWidth * 0.32))
      const next = Math.max(180, Math.min(maxW, startWidth + ev.clientX - startX))
      setDataBankWidth(next)
    }
    function onUp() {
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerup', onUp)
    }
    document.addEventListener('pointermove', onMove)
    document.addEventListener('pointerup', onUp)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <DragOverlay dropAnimation={null}>
        {activeItem && (
          <div className="relative">
            <DataItemCard item={activeItem} isOverlay />
            {selectionCount > 1 && (
              <span className="absolute -top-2 -right-2 bg-violet-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center shadow-lg">
                {selectionCount}
              </span>
            )}
          </div>
        )}
        {activeTrainedModel && (
          <div
            className="glass-card px-3 py-2 flex items-center gap-2 shadow-xl"
            style={{ border: '1px solid rgba(52,211,153,0.4)', pointerEvents: 'none' }}
          >
            <span className="text-base">🤖</span>
            <span className="text-sm font-heading font-bold text-white">{activeTrainedModel.name}</span>
            <span className="text-xs text-emerald-400 font-body">✓ Trained</span>
          </div>
        )}
        {activeSavedDataset && (
          <div
            className="glass-card px-3 py-2 flex items-center gap-2 shadow-xl"
            style={{ border: '1px solid rgba(139,92,246,0.4)', pointerEvents: 'none' }}
          >
            <span className="text-base">💾</span>
            <span className="text-sm font-heading font-bold text-white">{activeSavedDataset.name}</span>
            <span className="text-xs text-violet-400 font-body">drop to load</span>
          </div>
        )}
        {activePaletteBlock && (
          <div
            className="glass-card px-3 py-2 flex items-center gap-2 shadow-xl"
            style={{ border: '1px solid rgba(139,92,246,0.4)', pointerEvents: 'none' }}
          >
            <span className="text-base">
              {activePaletteBlock === 'door' ? '🚪'
                : activePaletteBlock === 'bulb' ? '💡'
                : activePaletteBlock === 'fan' ? '🌀'
                : activePaletteBlock === 'alarm' ? '🚨'
                : activePaletteBlock === 'sensor-temperature' ? '🌡️'
                : activePaletteBlock === 'sensor-light' ? '💡'
                : activePaletteBlock === 'sensor-motion' ? '👁️'
                : activePaletteBlock === 'sensor-humidity' ? '💧'
                : activePaletteBlock === 'sensor-text' ? '📝'
                : activePaletteBlock === 'condition' ? '📋'
                : activePaletteBlock === 'switch' ? '🎚️'
                : activePaletteBlock === 'logic-and' ? '∧'
                : activePaletteBlock === 'logic-or' ? '∨'
                : activePaletteBlock === 'logic-not' ? '¬'
                : '📦'}
            </span>
            <span className="text-sm font-heading font-bold text-white capitalize">
              {activePaletteBlock.replace(/-/g, ' ')}
            </span>
            <span className="text-xs text-violet-400 font-body">drop on canvas</span>
          </div>
        )}
      </DragOverlay>

      <div className="h-screen flex flex-col overflow-hidden">
        <TopNav />

        {/* Curriculum sidebar + canvas area */}
        <div className="flex flex-1 min-h-0 overflow-hidden">

          {/* Curriculum column — always a column; collapses to icon strip, never floats */}
          <div
            ref={curriculumColumnRef}
            className="flex-shrink-0 relative overflow-hidden border-r border-white/10 transition-[width] duration-300 ease-in-out"
            style={{
              width: curriculumCollapsed ? 48 : panelWidth,
              minWidth: curriculumCollapsed ? 48 : 200,
            }}
          >
            {showBigLesson ? null : curriculumCollapsed ? (
              /* Collapsed icon strip */
              <div className="h-full flex flex-col items-center pt-3 gap-2">
                <button
                  onClick={toggleCurriculumPanel}
                  data-tour="curriculum-open"
                  title="Open Curriculum"
                  className="w-9 h-9 rounded-2xl flex items-center justify-center text-xl
                    bg-gradient-to-br from-violet-500/30 to-teal-500/20
                    border border-violet-500/30
                    shadow-[0_0_14px_rgba(124,58,237,0.35)]
                    hover:shadow-[0_0_20px_rgba(124,58,237,0.55)]
                    hover:scale-110 transition-all duration-200"
                >
                  🧠
                </button>
                <div className="flex-1 flex items-center justify-center overflow-hidden">
                  <span className="text-[9px] font-heading font-bold text-violet-300/50 uppercase tracking-[0.2em] select-none"
                    style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                    Curriculum
                  </span>
                </div>
              </div>
            ) : (
              /* Expanded full panel */
              <motion.div
                className="h-full"
                style={{ width: panelWidth, minWidth: panelWidth }}
                // Comes in as the reader finishes shrinking into this spot.
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, delay: reduceMotion ? 0 : 0.22 }}
              >
                <CurriculumPanel />
              </motion.div>
            )}
            {!curriculumCollapsed && (
              <div
                className="absolute -right-1.5 top-0 bottom-0 w-3 cursor-col-resize z-20 touch-none flex justify-center group"
                onPointerDown={handleResizeStart}
              >
                <div className="w-1 h-full group-hover:bg-violet-500/40 group-active:bg-violet-500/60 transition-colors" />
              </div>
            )}
          </div>

          {/* Canvas area — DataBank + Inspector float inside, exactly as committed build */}
          <div className="relative flex-1 overflow-hidden">

            {/* Full-bleed canvas */}
            <div className="absolute inset-0">
              <DatasetCanvas />
            </div>

            {/* Toolbar — centered in the space between the floating panels */}
            <div
              ref={toolbarSlotRef}
              // Right edge clears the Inspector, whose width is breakpoint-based
              // (w-52 / lg:w-56 / xl:w-64 / 2xl:w-80, plus its right-4 inset and a gap).
              className={`absolute top-4 z-20 flex flex-col items-center gap-2 pointer-events-none transition-all duration-300 ${
                selectedBlockId ? 'right-[15rem] lg:right-[16rem] xl:right-[18rem] 2xl:right-[22rem]' : 'right-4'
              }`}
              style={{
                left: leftPanelCollapsed ? '8rem' : `${dataBankWidth + 32}px`,
              }}
            >
              <div data-canvas-toolbar className="pointer-events-auto max-w-full">
                <CanvasToolbar compact={toolbarCompact} />
              </div>
              <CanvasNameChip hidden={showBigLesson || tourActive || missionActive} />
            </div>

            {/* Floating DataBank (left) */}
            {leftPanelCollapsed ? (
              <GlowButton
                data-tour="data-panel-open"
                size="sm"
                variant="primary"
                onClick={toggleLeftPanel}
                title="Show Data Bank"
                className="absolute top-4 left-4 z-20"
              >
                🗃️ Data-Panel
              </GlowButton>
            ) : (
              // data-canvas-avoid: click-to-add must not drop new blocks underneath this panel.
              <div data-canvas-avoid data-data-panel className="absolute top-4 left-4 z-20 h-[calc(100%-2rem)] flex flex-col" style={{ width: dataBankWidth }}>
                <button
                  onClick={toggleLeftPanel}
                  title="Hide Data Bank"
                  className="absolute -top-3 -right-3 z-30 glass-panel w-8 h-8 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <PanelToggleIcon side="left" />
                </button>
                <div
                  className="absolute -right-1.5 top-0 bottom-0 w-3 cursor-col-resize z-20 touch-none flex justify-center group"
                  onPointerDown={handleDataBankResizeStart}
                >
                  <div className="w-1 h-full group-hover:bg-violet-500/40 group-active:bg-violet-500/60 transition-colors" />
                </div>
                <DataBank />
              </div>
            )}

            {/* Inspector (right) — shown only when a block is selected */}
            {selectedBlockId && (
              <div data-properties-panel data-canvas-avoid className="absolute top-4 right-4 z-20 w-52 lg:w-56 xl:w-64 2xl:w-80 h-[calc(100%-2rem)] flex flex-col">
                <div className="flex flex-col gap-3 overflow-y-auto overflow-x-hidden min-h-0 flex-1">
                  {selectedBlockType === 'rl-gridworld' ? (
                    <RLInspector key={selectedBlockId} />
                  ) : selectedBlockType === 'model' ? (
                    <ModelInspector key={selectedBlockId} />
                  ) : selectedBlockType === 'sensor' ? (
                    <SensorInspector key={selectedBlockId} />
                  ) : selectedBlockType === 'condition' ? (
                    <ConditionInspector key={selectedBlockId} />
                  ) : selectedBlockType === 'timer' ? (
                    <TimerInspector key={selectedBlockId} />
                  ) : (selectedBlockType === 'switch' || selectedBlockType === 'logic' || selectedBlockType === 'fan' || selectedBlockType === 'alarm' || selectedBlockType === 'ac' || selectedBlockType === 'phoneunlock' || selectedBlockType === 'display' || selectedBlockType === 'bin' || selectedBlockType === 'door' || selectedBlockType === 'bulb') ? (
                    <LogicInspector key={selectedBlockId} />
                  ) : (
                    <BlockInspector key={selectedBlockId} />
                  )}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* Read big: the lesson fills the whole screen, header to footer (above the Getting Started pill,
          below the welcome and tour cards). */}
      <AnimatePresence custom={columnZoom()}>
        {showBigLesson && (
          <motion.div
            key="reader"
            data-lesson-big
            className="fixed inset-0 z-[9500] overflow-hidden"
            style={{ transformOrigin: '0 0' }}
            custom={columnZoom()}
            variants={{
              side: (z: ReturnType<typeof columnZoom>) =>
                reduceMotion ? { opacity: 0 } : { ...z, opacity: 0.3, borderRadius: 24 },
              open: { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1, borderRadius: 0 },
            }}
            initial="side"
            animate="open"
            exit="side"
            transition={{ duration: reduceMotion ? 0.15 : 0.38, ease: [0.32, 0.72, 0, 1] }}
          >
            <CurriculumPanel big />
          </motion.div>
        )}
      </AnimatePresence>

      <BadgeToast />
      <EducationalOverlay />
      <WelcomeCard />
      <TourOverlay />
      <FinishCard />
      <MissionsPanel />
      <GettingStartedChecklist />
      <WelcomeVideoModal />
      <MissionCard />
      <RestoreBlocksPill />
      <MilestoneCelebration />
      <TrophyCase />
      <TestResultsModal />
      <ClusterResultsModal />
      <LabellingModal />
    </DndContext>
  )
}
