import { create } from 'zustand'
import { useRuleStore } from '@/store/useRuleStore'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useDatasetStore } from '@/store/useDatasetStore'
import { useModelStore } from '@/store/useModelStore'
import { useRLStore } from '@/store/useRLStore'
import { useCanvasStore } from '@/store/useCanvasStore'
import { useUIStore } from '@/store/useUIStore'

/**
 * Missions start on an empty canvas. Before clearing, the kid's blocks are put aside here
 * (saved with the project by src/lib/storage/projectStorage.ts, so a refresh doesn't lose them) and can be
 * brought back once missions are done.
 * Wires live on the blocks themselves (e.g. a condition's sensor id), so restoring blocks restores the wiring too.
 * Data Bank items, trained models and badges are not canvas blocks and are never touched.
 */

type AnyStore = { getState: () => object; setState: (p: Record<string, unknown>) => void }
type Block = { id: string }

/** Every store array that holds canvas blocks. */
const CANVAS: Array<[AnyStore, string[]]> = [
  [useRuleStore as unknown as AnyStore, [
    'sensorBlocks', 'conditionBlocks', 'switchBlocks', 'logicBlocks', 'fanBlocks', 'alarmBlocks',
    'acBlocks', 'phoneUnlockBlocks', 'displayBlocks', 'binBlocks', 'timerBlocks',
  ]],
  [useWorkflowStore as unknown as AnyStore, ['doorBlocks', 'bulbBlocks']],
  [useDatasetStore as unknown as AnyStore, ['labelledBlocks', 'unlabelledBlocks']],
  [useModelStore as unknown as AnyStore, ['modelBlocks']],
  [useRLStore as unknown as AnyStore, ['rlBlocks']],
  [useCanvasStore as unknown as AnyStore, ['textBlocks', 'imageBlocks']],
]

type Backup = Record<string, Block[]>

/** The old localStorage home of the backup (read once, when moving the project to IndexedDB). */
export const BACKUP_KEY = 'abcai_canvas_backup_v1'
/** The put-aside blocks. Loaded with the project (setCanvasBackupFromStorage); saved by projectStorage. */
let backup: Backup | null = null

const arr = (store: AnyStore, key: string) => ((store.getState() as Record<string, unknown>)[key] as Block[] | undefined) ?? []

const readBackup = (): Backup | null => backup

const hasAny = (b: Backup | null) => !!b && Object.values(b).some((a) => a.length > 0)

/**
 * Whether there are put-aside blocks to bring back (drives the "Bring back my blocks" button).
 * `version` goes up on every change, so the project's save knows to write the backup again.
 */
export const useCanvasBackupStore = create<{ hasBackup: boolean; version: number; refresh: () => void }>((set) => ({
  hasBackup: false,
  version: 0,
  refresh: () => set((s) => ({ hasBackup: hasAny(readBackup()), version: s.version + 1 })),
}))

const refresh = () => useCanvasBackupStore.getState().refresh()

function writeBackup(b: Backup | null) {
  backup = b && hasAny(b) ? b : null
  refresh()
}

/** The backup to save (null when there is none). */
export const getCanvasBackup = (): CanvasBlocks | null => backup

/** Set the backup that was loaded with the project (does not count as a change to save). */
export function setCanvasBackupFromStorage(b: CanvasBlocks | null) {
  backup = b && hasAny(b) ? b : null
  useCanvasBackupStore.setState({ hasBackup: hasAny(backup) })
}

/** Merge two lists of blocks, skipping ids that are already in the first. */
function merge(a: Block[], b: Block[]) {
  const ids = new Set(a.map((x) => x.id))
  return [...a, ...b.filter((x) => !ids.has(x.id))]
}

/** Every block on the canvas, by store array ("sensorBlocks", …). Wires live on the blocks. */
export type CanvasBlocks = Record<string, Block[]>

/** What only matters while the page is open (results, a running agent or timer): not kept. */
const RUNTIME: Record<string, (b: Record<string, unknown>) => Record<string, unknown>> = {
  modelBlocks: ({ testResults: _t, clusterResults: _c, liveResult: _l, ...b }) => ({
    ...b, testResults: null, clusterResults: null, liveResult: null, testLinkedBlockId: null, testStatus: 'idle',
  }),
  rlBlocks: ({ agentPos: _p, agentPath: _a, ...b }) => ({
    ...b, agentPos: null, agentPath: [], trainingStatus: b.trainingStatus === 'training' ? 'paused' : b.trainingStatus,
  }),
  timerBlocks: (b) => ({ ...b, isRunning: false, remainingSeconds: 0, currentOutput: null, lastTriggerInput: null }),
}

/** A copy of the canvas as it is now (empty arrays left out). */
export function snapshotCanvas(): CanvasBlocks {
  const out: CanvasBlocks = {}
  for (const [store, keys] of CANVAS) {
    for (const k of keys) {
      const list = arr(store, k)
      if (list.length) out[k] = RUNTIME[k] ? (list.map((b) => RUNTIME[k](b as unknown as Record<string, unknown>)) as unknown as Block[]) : list
    }
  }
  return out
}

/** Replace the whole canvas with these blocks (missing arrays become empty). */
export function loadCanvas(blocks: CanvasBlocks) {
  for (const [store, keys] of CANVAS) {
    if (!keys.some((k) => arr(store, k).length > 0 || (blocks[k]?.length ?? 0) > 0)) continue
    store.setState(Object.fromEntries(keys.map((k) => [k, blocks[k] ?? []])))
  }
  if (useUIStore.getState().selectedBlockId) useUIStore.getState().clearSelectedBlock()
  useRuleStore.getState().evaluateGraph()
}

export const hasBlocks = (b: CanvasBlocks | undefined) => !!b && Object.values(b).some((a) => a.length > 0)

export function isCanvasEmpty() {
  return CANVAS.every(([store, keys]) => keys.every((k) => arr(store, k).length === 0))
}

/** Remove every block from the canvas (reads the stores, so it works before React Flow re-renders). */
export function clearCanvas() {
  for (const [store, keys] of CANVAS) {
    if (keys.some((k) => arr(store, k).length > 0)) store.setState(Object.fromEntries(keys.map((k) => [k, []])))
  }
  if (useUIStore.getState().selectedBlockId) useUIStore.getState().clearSelectedBlock()
  useRuleStore.getState().evaluateGraph()
}

/**
 * Put the current canvas aside (added to any earlier backup, so back-to-back missions never
 * replace the kid's work with an empty canvas). Returns true if anything was saved.
 */
export function backupCanvas(): boolean {
  if (isCanvasEmpty()) return false
  const prev = readBackup() ?? {}
  const next: Backup = { ...prev }
  for (const [store, keys] of CANVAS) {
    for (const k of keys) next[k] = merge(prev[k] ?? [], arr(store, k))
  }
  writeBackup(next)
  return true
}

/** Forget the put-aside blocks for good (the kid chose not to bring them back). */
export function discardCanvasBackup() {
  writeBackup(null)
}

/** Put the saved blocks back on the canvas (next to anything already there) and forget the backup. */
export function restoreCanvasBackup(): boolean {
  const b = readBackup()
  if (!hasAny(b)) {
    writeBackup(null)
    return false
  }
  for (const [store, keys] of CANVAS) {
    const patch = Object.fromEntries(keys.filter((k) => b![k]?.length).map((k) => [k, merge(arr(store, k), b![k])]))
    if (Object.keys(patch).length) store.setState(patch)
  }
  useRuleStore.getState().evaluateGraph()
  writeBackup(null)
  return true
}
