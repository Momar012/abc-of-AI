/*
 * Where the kid's project is saved: everything heavy (Data Bank pictures, saved datasets, trained models, every lab's
 * canvas, the mission backup). Small things (progress, ticks, tour, UI) stay in their own localStorage keys.
 *
 * IndexedDB (src/lib/storage/idb.ts) is used when the browser has it, which is almost always: free, offline, and far
 * bigger than localStorage's ~5 MB. Pictures are kept once each, as binary, and shared by the Data Bank and every saved
 * dataset that uses them. In memory nothing changes: pictures are still data URLs, so training, testing, thumbnails and
 * export work as before.
 *
 * The first time a browser with an older (localStorage) project opens the app, the project is copied into IndexedDB,
 * read back and compared, and only then are the old keys removed. If anything goes wrong it keeps running from
 * localStorage and tries again next time: moving never loses work.
 */

import type { TrainedModel } from '@/types/model'
import type { DataItem } from '@/types/dataset'
import type { ImageBlock } from '@/types/rules'
import {
  KEY as PROJECT_KEY,
  loadFromLocalStorage,
  saveToLocalStorage,
  toPersisted,
  normalizeProject,
  isQuotaExceededError,
  type PersistedState,
  type ProjectInput,
  type SaveResult,
} from '@/store/persistence'
import { useWorkspaceStore, WORKSPACES_KEY, PLAYGROUND, type WorkspacesData, type Workspace } from '@/store/useWorkspaceStore'
import { BACKUP_KEY, getCanvasBackup, useCanvasBackupStore, type CanvasBlocks } from '@/lib/canvas/canvasBackup'
import { DEFAULT_SPLIT } from '@/lib/constants'
import { idbAvailable, idbGet, idbGetMany, idbKeys, idbWrite, requestPersistentStorage, type WriteOps } from './idb'

export interface LoadedProject {
  project: PersistedState | null
  workspaces: WorkspacesData | null
  backup: CanvasBlocks | null
}

/**
 * idb: IndexedDB. local: localStorage (no IndexedDB here, or moving failed this time).
 * off: IndexedDB holds the project but can't be opened right now: load nothing and SAVE NOTHING, so an empty
 * page never overwrites the real project.
 */
export type StorageMode = 'idb' | 'local' | 'off'

/** Set once a project has moved to IndexedDB: from then on, IndexedDB is the only copy. */
const MOVED_FLAG = 'abcai_storage'

/** Stands in for a picture's bytes in the saved JSON; the bytes are in the images store. */
const IN_IDB = '@idb'

let mode: StorageMode = 'local'
export const storageMode = () => mode

// ── Pictures: data URL <-> Blob ──────────────────────────────────────────────

function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',')
  const header = dataUrl.slice(0, comma)
  const mime = /^data:([^;,]+)/.exec(header)?.[1] ?? 'image/jpeg'
  const bin = atob(dataUrl.slice(comma + 1))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })

const bankKey = (id: string) => `bank:${id}`
const blockKey = (id: string) => `block:${id}`
const isDataUrl = (s: string | undefined): s is string => !!s && s.startsWith('data:')

// ── Trained models: feature lists as Float32Array (4x smaller than JSON numbers, and exact) ──

type StoredModel = Omit<TrainedModel, 'knnData'> & {
  knnData: Record<string, { values: Float32Array | number[]; shape: number[] }>
}

const packModel = (m: TrainedModel): StoredModel => ({
  ...m,
  knnData: Object.fromEntries(
    Object.entries(m.knnData ?? {}).map(([k, v]) => [k, { values: Float32Array.from(v.values), shape: v.shape }])
  ),
})

const unpackModel = (m: StoredModel): TrainedModel => ({
  ...m,
  knnData: Object.fromEntries(
    Object.entries(m.knnData ?? {}).map(([k, v]) => [k, { values: Array.from(v.values), shape: v.shape }])
  ),
})

// ── What IndexedDB already holds (so a save only writes what's new, and can tidy what's gone) ──

let knownImages = new Set<string>()
/** Model id -> the in-memory object last written (a different object means the model changed). */
let writtenModels = new Map<string, TrainedModel | null>()
let lastWorkspaces: WorkspacesData | null = null
let lastBackup: CanvasBlocks | null | undefined

async function primeCaches() {
  knownImages = new Set(await idbKeys('images'))
  writtenModels = new Map((await idbKeys('models')).map((k) => [k, null]))
  lastWorkspaces = null
  lastBackup = undefined
}

// ── Saving to IndexedDB ──────────────────────────────────────────────────────

type StoredProject = Omit<PersistedState, 'trainedModels'> & { trainedModelIds: string[] }

interface Snapshot {
  project: PersistedState
  workspaces: WorkspacesData
  backup: CanvasBlocks | null
}

/** One save, as ONE transaction: new pictures, changed models, the JSON parts, and removal of what nothing uses. */
async function idbSave(snap: Snapshot): Promise<SaveResult> {
  const referenced = new Set<string>()
  const newImages = new Map<string, Blob>()

  const takeImage = (key: string, dataUrl: string) => {
    referenced.add(key)
    if (!knownImages.has(key) && !newImages.has(key)) newImages.set(key, dataUrlToBlob(dataUrl))
  }
  const stripItem = <T extends Omit<DataItem, 'thumbnailUrl'>>(item: T): T => {
    const { thumbnailUrl: _t, ...rest } = item as T & { thumbnailUrl?: string }
    if (item.type !== 'image') return rest as T
    if (isDataUrl(item.content)) takeImage(bankKey(item.id), item.content)
    else if (item.content === IN_IDB) referenced.add(bankKey(item.id))
    return { ...rest, content: isDataUrl(item.content) || item.content === IN_IDB ? IN_IDB : item.content } as T
  }
  const stripImageBlocks = (blocks: ImageBlock[] | undefined) =>
    blocks?.map((b) => {
      if (isDataUrl(b.src)) takeImage(blockKey(b.id), b.src)
      else if (b.src === IN_IDB) referenced.add(blockKey(b.id))
      return { ...b, src: isDataUrl(b.src) || b.src === IN_IDB ? IN_IDB : b.src }
    })
  const stripCanvas = (c: CanvasBlocks | null): CanvasBlocks | null =>
    c && (c.imageBlocks ? { ...c, imageBlocks: stripImageBlocks(c.imageBlocks as unknown as ImageBlock[]) as unknown as CanvasBlocks[string] } : c)

  const { trainedModels: models = [], ...p } = snap.project
  const project: StoredProject = {
    ...p,
    trainedModelIds: models.map((m) => m.id),
    bankItems: p.bankItems.map(stripItem),
    savedDatasets: (p.savedDatasets ?? []).map((sd) => ({ ...sd, bankItems: sd.bankItems.map(stripItem) })),
    imageBlocks: stripImageBlocks(p.imageBlocks),
  }

  const wsChanged = snap.workspaces !== lastWorkspaces
  const workspaces: WorkspacesData = {
    ...snap.workspaces,
    workspaces: Object.fromEntries(
      Object.entries(snap.workspaces.workspaces).map(([id, w]): [string, Workspace] => [id, { ...w, blocks: stripCanvas(w.blocks) ?? {} }])
    ),
  }
  const backup = stripCanvas(snap.backup)

  const modelPuts = models.filter((m) => writtenModels.get(m.id) !== m)
  const modelIds = new Set(models.map((m) => m.id))
  const modelDels = Array.from(writtenModels.keys()).filter((id) => !modelIds.has(id))
  const imageDels = Array.from(knownImages).filter((k) => !referenced.has(k))

  const kv: Array<[string, unknown]> = [['project', project]]
  if (wsChanged) kv.push(['workspaces', workspaces])
  if (snap.backup !== lastBackup) kv.push(['canvasBackup', backup])

  const ops: WriteOps = {
    put: {
      images: Array.from(newImages),
      models: modelPuts.map((m) => [m.id, packModel(m)]),
      kv,
    },
    del: { images: imageDels, models: modelDels },
  }
  try {
    await idbWrite(ops)
  } catch (err) {
    const quota = isQuotaExceededError(err) || (err as { name?: string })?.name === 'QuotaExceededError'
    return { ok: false, quotaExceeded: quota }
  }
  newImages.forEach((_, k) => knownImages.add(k))
  imageDels.forEach((k) => knownImages.delete(k))
  modelPuts.forEach((m) => writtenModels.set(m.id, m))
  modelDels.forEach((id) => writtenModels.delete(id))
  lastWorkspaces = snap.workspaces
  lastBackup = snap.backup
  return { ok: true }
}

// ── Loading from IndexedDB ───────────────────────────────────────────────────

async function idbLoad(): Promise<LoadedProject> {
  const stored = await idbGet<StoredProject>('kv', 'project')
  const ws = (await idbGet<WorkspacesData>('kv', 'workspaces')) ?? null
  const backup = (await idbGet<CanvasBlocks | null>('kv', 'canvasBackup')) ?? null

  // Every picture the project refers to, fetched in one go.
  const keys = new Set<string>()
  const wantItems = (items: Array<Omit<DataItem, 'thumbnailUrl'>>) =>
    items.forEach((i) => i.type === 'image' && i.content === IN_IDB && keys.add(bankKey(i.id)))
  const wantBlocks = (blocks: unknown) =>
    ((blocks as ImageBlock[] | undefined) ?? []).forEach((b) => b.src === IN_IDB && keys.add(blockKey(b.id)))
  if (stored) {
    wantItems(stored.bankItems)
    ;(stored.savedDatasets ?? []).forEach((sd) => wantItems(sd.bankItems))
    wantBlocks(stored.imageBlocks)
  }
  Object.values(ws?.workspaces ?? {}).forEach((w) => wantBlocks(w.blocks?.imageBlocks))
  wantBlocks(backup?.imageBlocks)

  const blobs = await idbGetMany<Blob>('images', Array.from(keys))
  const urls = new Map<string, string>()
  await Promise.all(Array.from(blobs).map(async ([k, b]) => urls.set(k, await blobToDataUrl(b))))

  const fillItem = <T extends Omit<DataItem, 'thumbnailUrl'>>(i: T): T =>
    i.type === 'image' && i.content === IN_IDB ? { ...i, content: urls.get(bankKey(i.id)) ?? '' } : i
  const fillBlocks = <T,>(blocks: T): T =>
    (blocks
      ? (blocks as unknown as ImageBlock[]).map((b) => (b.src === IN_IDB ? { ...b, src: urls.get(blockKey(b.id)) ?? '' } : b))
      : blocks) as T
  const fillCanvas = (c: CanvasBlocks | null) => (c && c.imageBlocks ? { ...c, imageBlocks: fillBlocks(c.imageBlocks) } : c)

  let project: PersistedState | null = null
  if (stored) {
    const models = await idbGetMany<StoredModel>('models', stored.trainedModelIds ?? [])
    const trainedModels = (stored.trainedModelIds ?? []).flatMap((id) => {
      const m = models.get(id)
      if (!m) return []
      const tm = unpackModel(m)
      writtenModels.set(id, tm) // the object the store will hold: unchanged models aren't written again
      return [tm]
    })
    const { trainedModelIds: _ids, ...rest } = stored
    project = normalizeProject({
      ...rest,
      trainedModels,
      bankItems: rest.bankItems.map(fillItem),
      savedDatasets: (rest.savedDatasets ?? []).map((sd) => ({ ...sd, bankItems: sd.bankItems.map(fillItem) })),
      imageBlocks: fillBlocks(rest.imageBlocks),
    })
    // normalizeProject maps models through unchanged, so keep the same objects as writtenModels.
    project.trainedModels = trainedModels
  }
  const workspaces = ws
    ? {
        ...ws,
        workspaces: Object.fromEntries(
          Object.entries(ws.workspaces).map(([id, w]): [string, Workspace] => [id, { ...w, blocks: fillCanvas(w.blocks) ?? {} }])
        ),
      }
    : null
  return { project, workspaces, backup: fillCanvas(backup) }
}

// ── localStorage (old home, and the fallback) ────────────────────────────────

function localLoad(): LoadedProject {
  const read = <T,>(key: string): T | null => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : null
    } catch {
      return null
    }
  }
  const ws = read<{ state?: Partial<WorkspacesData> }>(WORKSPACES_KEY)?.state
  return {
    project: loadFromLocalStorage(),
    workspaces: ws ? { activeId: ws.activeId ?? PLAYGROUND, workspaces: ws.workspaces ?? {}, started: ws.started ?? {} } : null,
    backup: read<CanvasBlocks>(BACKUP_KEY),
  }
}

function localSave(input: ProjectInput, workspaces: WorkspacesData, backup: CanvasBlocks | null): SaveResult {
  const first = saveToLocalStorage(input)
  try {
    // Same shape zustand's persist used, so an older build can still read it.
    localStorage.setItem(WORKSPACES_KEY, JSON.stringify({ state: workspaces, version: 1 }))
    if (backup) localStorage.setItem(BACKUP_KEY, JSON.stringify(backup))
    else localStorage.removeItem(BACKUP_KEY)
  } catch (err) {
    if (first.ok) return { ok: false, quotaExceeded: isQuotaExceededError(err) }
  }
  return first
}

const removeLocalCopies = () => [PROJECT_KEY, WORKSPACES_KEY, BACKUP_KEY].forEach((k) => localStorage.removeItem(k))

// ── Checking a move: is what IndexedDB gives back the same as what went in? ──

/** JSON with every object's keys sorted, so the same data always gives the same text. */
function stableStringify(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null'
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? 'null' : stableStringify(x))).join(',')}]`
  const o = v as Record<string, unknown>
  return `{${Object.keys(o)
    .filter((k) => o[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(o[k])}`)
    .join(',')}}`
}

/** The project as comparable text: thumbnails are fresh object URLs on every load, so leave them out. */
function comparable(l: LoadedProject) {
  const noThumb = (items: Array<{ thumbnailUrl?: string }>) => items.map(({ thumbnailUrl: _t, ...i }) => i)
  const p = l.project
  return stableStringify({
    project: p && {
      ...p,
      savedAt: 0,
      // Models are kept as 32-bit numbers (what training produces anyway): compare at that precision.
      trainedModels: (p.trainedModels ?? []).map((m) => ({
        ...m,
        knnData: Object.fromEntries(
          Object.entries(m.knnData ?? {}).map(([k, v]) => [k, { ...v, values: v.values.map((x) => Math.fround(x)) }])
        ),
      })),
      bankItems: noThumb(p.bankItems as DataItem[]),
      savedDatasets: (p.savedDatasets ?? []).map((sd) => ({ ...sd, bankItems: noThumb(sd.bankItems as DataItem[]) })),
    },
    workspaces: l.workspaces,
    backup: l.backup ?? null,
  })
}

const hasData = (l: LoadedProject) => !!(l.project || (l.workspaces && Object.keys(l.workspaces.workspaces).length) || l.backup)

const asSnapshot = (l: LoadedProject): Snapshot => ({
  project: l.project ?? toPersisted(EMPTY_INPUT),
  workspaces: l.workspaces ?? { activeId: PLAYGROUND, workspaces: {}, started: {} },
  backup: l.backup,
})

const EMPTY_INPUT: ProjectInput = {
  bankItems: [], labelledBlocks: [], unlabelledBlocks: [], splitConfig: { ...DEFAULT_SPLIT },
  earnedBadges: [], currentDatasetName: 'My Dataset', savedDatasets: [], modelBlocks: [], trainedModels: [], rlBlocks: [],
  doorBlocks: [], bulbBlocks: [], sensorBlocks: [], conditionBlocks: [], switchBlocks: [], logicBlocks: [], fanBlocks: [],
  alarmBlocks: [], acBlocks: [], phoneUnlockBlocks: [], displayBlocks: [], binBlocks: [], timerBlocks: [], textBlocks: [],
  imageBlocks: [], workspaceId: PLAYGROUND,
}

// ── Public: load once, then save on change ───────────────────────────────────

/**
 * Load the project (moving an older localStorage project into IndexedDB first, if there is one).
 * Call once on page load; saving stays off until it has finished.
 */
export async function loadProject(): Promise<LoadedProject> {
  ready = false
  const moved = localStorage.getItem(MOVED_FLAG) === 'idb'
  if (!(await idbAvailable())) {
    // IndexedDB holds the only copy but won't open (rare): show nothing and save nothing this time.
    mode = moved ? 'off' : 'local'
    return mode === 'off' ? { project: null, workspaces: null, backup: null } : localLoad()
  }
  requestPersistentStorage()
  await primeCaches()
  if (moved) {
    mode = 'idb'
    removeLocalCopies() // leftovers from an interrupted move: IndexedDB is the real copy
    return idbLoad()
  }
  const local = localLoad()
  const inIdb = await idbGet<StoredProject>('kv', 'project')
  // Nothing old to move, or IndexedDB already has a strictly newer copy (the marker went missing): IndexedDB wins.
  if (!hasData(local) || (inIdb?.savedAt && inIdb.savedAt > (local.project?.savedAt ?? 0))) {
    mode = 'idb'
    if (hasData(local)) removeLocalCopies()
    localStorage.setItem(MOVED_FLAG, 'idb')
    return idbLoad()
  }
  // Move the older project: copy, read back, compare, and only then remove the old copy.
  try {
    const r = await idbSave(asSnapshot(local))
    if (!r.ok) throw new Error('could not write')
    await primeCaches()
    const back = await idbLoad()
    if (comparable(back) !== comparable(local)) throw new Error('read-back differs')
    removeLocalCopies()
    localStorage.setItem(MOVED_FLAG, 'idb')
    mode = 'idb'
    return back
  } catch (err) {
    console.warn('[storage] Moving the project to IndexedDB failed; staying on localStorage for now.', err)
    // Undo the unchecked copy, so it can never be taken for the real one; the next load tries again.
    await idbWrite({ del: { kv: ['project', 'workspaces', 'canvasBackup'] } }).catch(() => {})
    mode = 'local'
    return local
  }
}

let ready = false
let latest: ProjectInput | null = null
let timer: ReturnType<typeof setTimeout> | undefined
let saving = false
let again = false
let onResult: (r: SaveResult) => void = () => {}

/** Saving may start (call after the loaded project is in the stores). */
export function startSaving(resultListener: (r: SaveResult) => void) {
  onResult = resultListener
  ready = true
}

/** Save soon (debounced). The page passes the project; workspace and backup changes just ask for a save. */
export function scheduleSave(input?: ProjectInput) {
  if (input) latest = input
  if (!ready || !latest || mode === 'off') return
  clearTimeout(timer)
  timer = setTimeout(runSave, 500)
}

async function runSave() {
  if (saving) {
    again = true // one at a time, so an older save can never land after a newer one
    return
  }
  if (!latest) return
  saving = true
  const ws = useWorkspaceStore.getState()
  const workspaces: WorkspacesData =
    lastWorkspaces && lastWorkspaces.activeId === ws.activeId && lastWorkspaces.workspaces === ws.workspaces && lastWorkspaces.started === ws.started
      ? lastWorkspaces
      : { activeId: ws.activeId, workspaces: ws.workspaces, started: ws.started }
  const backup = getCanvasBackup()
  let result: SaveResult
  try {
    result = mode === 'idb' ? await idbSave({ project: toPersisted(latest), workspaces, backup }) : localSave(latest, workspaces, backup)
  } catch {
    result = { ok: false, quotaExceeded: false }
  }
  saving = false
  onResult(result)
  if (again) {
    again = false
    void runSave()
  }
}

// Lab canvases and the mission backup change outside the page's save effect: save those too.
if (typeof window !== 'undefined') {
  useWorkspaceStore.subscribe((s, p) => {
    if (s.workspaces !== p.workspaces || s.started !== p.started || s.activeId !== p.activeId) scheduleSave()
  })
  useCanvasBackupStore.subscribe((s, p) => {
    if (s.version !== p.version) scheduleSave()
  })
}
