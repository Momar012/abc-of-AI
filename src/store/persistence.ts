import { DataItem, LabelledDatasetBlock, UnlabelledDatasetBlock, SplitConfig, SavedDataset } from '@/types/dataset'
import { ModelBlock, TrainedModel } from '@/types/model'
import { RLGridworldBlock } from '@/types/rl'
import { DoorBlock, BulbBlock } from '@/types/workflow'
import { SensorBlock, ConditionBlock, SwitchBlock, LogicBlock, FanBlock, AlarmBlock, ACBlock, PhoneUnlockBlock, DisplayBlock, BinBlock, TimerBlock, TextBlock, ImageBlock } from '@/types/rules'

/** The old (localStorage) home of the project. Now only used when IndexedDB isn't available, see src/lib/storage/projectStorage.ts. */
export const KEY = 'abcai_dataset_v1'

export type SaveResult = { ok: true } | { ok: false; quotaExceeded: boolean }

export function isQuotaExceededError(err: unknown): boolean {
  return (
    err instanceof DOMException &&
    (err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014)
  )
}

export interface PersistedState {
  bankItems: Omit<DataItem, 'thumbnailUrl'>[]
  labelledBlocks: LabelledDatasetBlock[]
  unlabelledBlocks: UnlabelledDatasetBlock[]
  splitConfig: SplitConfig
  earnedBadges: string[]
  currentDatasetName: string
  savedDatasets: SavedDataset[]
  modelBlocks?: ModelBlock[]
  trainedModels?: TrainedModel[]
  rlBlocks?: RLGridworldBlock[]
  doorBlocks?: DoorBlock[]
  bulbBlocks?: BulbBlock[]
  sensorBlocks?: SensorBlock[]
  conditionBlocks?: ConditionBlock[]
  switchBlocks?: SwitchBlock[]
  logicBlocks?: LogicBlock[]
  fanBlocks?: FanBlock[]
  alarmBlocks?: AlarmBlock[]
  acBlocks?: ACBlock[]
  phoneUnlockBlocks?: PhoneUnlockBlock[]
  displayBlocks?: DisplayBlock[]
  binBlocks?: BinBlock[]
  timerBlocks?: TimerBlock[]
  textBlocks?: TextBlock[]
  imageBlocks?: ImageBlock[]
  /** Whose canvas the blocks above are (a lab card's or the Playground, see useWorkspaceStore). Older saves: the Playground. */
  workspaceId?: string
  /** When this was saved (decides which copy is newer if two exist). */
  savedAt?: number
}

/** Everything the page saves, as it is in memory (pictures as data URLs). */
export type ProjectInput = {
  bankItems: DataItem[]
  labelledBlocks: LabelledDatasetBlock[]
  unlabelledBlocks: UnlabelledDatasetBlock[]
  splitConfig: SplitConfig
  earnedBadges: string[]
  currentDatasetName: string
  savedDatasets: SavedDataset[]
  modelBlocks: ModelBlock[]
  trainedModels: TrainedModel[]
  rlBlocks: RLGridworldBlock[]
  doorBlocks: DoorBlock[]
  bulbBlocks: BulbBlock[]
  sensorBlocks: SensorBlock[]
  conditionBlocks: ConditionBlock[]
  switchBlocks: SwitchBlock[]
  logicBlocks: LogicBlock[]
  fanBlocks: FanBlock[]
  alarmBlocks: AlarmBlock[]
  acBlocks: ACBlock[]
  phoneUnlockBlocks: PhoneUnlockBlock[]
  displayBlocks: DisplayBlock[]
  binBlocks: BinBlock[]
  timerBlocks: TimerBlock[]
  textBlocks: TextBlock[]
  imageBlocks: ImageBlock[]
  workspaceId: string
}

/** The project as it is stored: the same as in memory, minus what only matters while the page is open. */
export function toPersisted(state: ProjectInput): PersistedState {
  return {
    bankItems: state.bankItems.map(({ thumbnailUrl: _, ...rest }) => rest),
    labelledBlocks: state.labelledBlocks,
    unlabelledBlocks: state.unlabelledBlocks,
    splitConfig: state.splitConfig,
    earnedBadges: state.earnedBadges,
    currentDatasetName: state.currentDatasetName,
    savedDatasets: state.savedDatasets,
    modelBlocks: state.modelBlocks.map(({ testResults: _t, clusterResults: _c, liveResult: _l, ...rest }) => rest as ModelBlock),
    trainedModels: state.trainedModels,
    rlBlocks: state.rlBlocks.map(({ agentPos: _p, agentPath: _a, ...rest }) => rest as RLGridworldBlock),
    doorBlocks: state.doorBlocks.map(({ isOpen: _, ...rest }) => ({ ...rest, isOpen: false })),
    bulbBlocks: state.bulbBlocks.map(({ isOn: _, ...rest }) => ({ ...rest, isOn: false })),
    sensorBlocks: state.sensorBlocks,
    switchBlocks: state.switchBlocks,
    conditionBlocks: state.conditionBlocks.map(({ currentOutput: _, ...rest }) => ({ ...rest, currentOutput: null })),
    logicBlocks: state.logicBlocks.map(({ currentOutput: _, ...rest }) => ({ ...rest, currentOutput: null })),
    fanBlocks: state.fanBlocks.map(({ isOn: _, ...rest }) => ({ ...rest, isOn: false })),
    alarmBlocks: state.alarmBlocks.map(({ isOn: _, ...rest }) => ({ ...rest, isOn: false })),
    acBlocks: state.acBlocks.map(({ isOn: _, ...rest }) => ({ ...rest, isOn: false })),
    phoneUnlockBlocks: state.phoneUnlockBlocks.map(({ isOn: _, ...rest }) => ({ ...rest, isOn: false })),
    displayBlocks: state.displayBlocks.map(({ isOn: _, ...rest }) => ({ ...rest, isOn: false })),
    binBlocks: state.binBlocks.map(({ isOn: _, ...rest }) => ({ ...rest, isOn: false })),
    timerBlocks: state.timerBlocks.map(({ isRunning: _r, remainingSeconds: _s, currentOutput: _o, lastTriggerInput: _l, ...rest }) => ({
      ...rest, isRunning: false, remainingSeconds: 0, currentOutput: null, lastTriggerInput: null,
    })),
    textBlocks: state.textBlocks,
    imageBlocks: state.imageBlocks,
    workspaceId: state.workspaceId,
    savedAt: Date.now(),
  }
}

export function saveToLocalStorage(state: ProjectInput): SaveResult {
  try {
    localStorage.setItem(KEY, JSON.stringify(toPersisted(state)))
    return { ok: true }
  } catch (err) {
    // Storage quota exceeded (knnData/images can be large) or unavailable.
    // setItem throws before writing anything, so the previous successful
    // snapshot is untouched — only changes since then are at risk.
    return { ok: false, quotaExceeded: isQuotaExceededError(err) }
  }
}

export function loadFromLocalStorage(): PersistedState | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    return normalizeProject(JSON.parse(raw) as PersistedState)
  } catch {
    return null
  }
}

/** A stored project made ready for the stores: thumbnails rebuilt, defaults filled in, page-only state reset. */
export function normalizeProject(parsed: PersistedState): PersistedState {
  const bankItems = parsed.bankItems.map((item) => {
    if (item.type === 'image' && item.content) {
      const blob = base64ToBlob(item.content, 'image/jpeg')
      return { ...item, thumbnailUrl: URL.createObjectURL(blob) }
    }
    return item
  })
  // Migrate old saved snapshots' bankItems thumbnailUrls
  const savedDatasets = (parsed.savedDatasets ?? []).map((sd) => ({
    ...sd,
    bankItems: sd.bankItems.map((item) => {
      if (item.type === 'image' && item.content) {
        try {
          const blob = base64ToBlob(item.content, 'image/jpeg')
          return { ...item, thumbnailUrl: URL.createObjectURL(blob) }
        } catch { return item }
      }
      return item
    }),
  }))
  return {
    ...parsed,
    bankItems,
    currentDatasetName: parsed.currentDatasetName ?? 'My Dataset',
    savedDatasets,
    modelBlocks: (parsed.modelBlocks ?? []).map((b) => ({
      ...b,
      clusterCount: b.clusterCount ?? null,
      testLinkedBlockId: null,
      testStatus: 'idle' as const,
      testResults: null,
      clusterResults: null,
      liveLinkedSensorId: b.liveLinkedSensorId ?? null,
      liveResult: null,
    })),
    trainedModels: parsed.trainedModels ?? [],
    rlBlocks: (parsed.rlBlocks ?? []).map((b) => ({
      ...b,
      agentPos: null,
      agentPath: [],
      trainingStatus: b.trainingStatus === 'training' ? 'paused' as const : b.trainingStatus,
    })),
    doorBlocks: (parsed.doorBlocks ?? []).map((b) => ({ ...b, isOpen: false })),
    bulbBlocks: (parsed.bulbBlocks ?? []).map((b) => ({ ...b, isOn: false })),
    // The light sensor used to be called "Light Level": rename blocks that still have that default name.
    sensorBlocks: (parsed.sensorBlocks ?? []).map((b) => (b.name === '💡 Light Level' ? { ...b, name: '💡 Light Sensor' } : b)),
    switchBlocks: parsed.switchBlocks ?? [],
    conditionBlocks: (parsed.conditionBlocks ?? []).map((b) => ({ ...b, currentOutput: null })),
    logicBlocks: (parsed.logicBlocks ?? []).map((b) => ({ ...b, currentOutput: null })),
    fanBlocks: (parsed.fanBlocks ?? []).map((b) => ({ ...b, isOn: false })),
    alarmBlocks: (parsed.alarmBlocks ?? []).map((b) => ({ ...b, isOn: false })),
    acBlocks: (parsed.acBlocks ?? []).map((b) => ({ ...b, isOn: false })),
    phoneUnlockBlocks: (parsed.phoneUnlockBlocks ?? []).map((b) => ({ ...b, isOn: false })),
    displayBlocks: (parsed.displayBlocks ?? []).map((b) => ({ ...b, isOn: false })),
    binBlocks: (parsed.binBlocks ?? []).map((b) => ({ ...b, isOn: false })),
    timerBlocks: (parsed.timerBlocks ?? []).map((b) => ({
      ...b, isRunning: false, remainingSeconds: 0, currentOutput: null, lastTriggerInput: null,
    })),
    textBlocks: parsed.textBlocks ?? [],
    imageBlocks: parsed.imageBlocks ?? [],
  }
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteString = atob(base64.split(',')[1] ?? base64)
  const buffer = new Uint8Array(byteString.length)
  for (let i = 0; i < byteString.length; i++) buffer[i] = byteString.charCodeAt(i)
  return new Blob([buffer], { type: mimeType })
}
