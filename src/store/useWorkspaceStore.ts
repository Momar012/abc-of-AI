import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { CanvasBlocks } from '@/lib/canvas/canvasBackup'

/**
 * Every Guided Lab and Challenge card has its own canvas (a "workspace"); Learn cards and free play
 * use the Playground. Only the canvas blocks are per workspace: the Data Bank, saved datasets and
 * trained models are shared by all of them (later labs use what earlier ones made).
 *
 * The canvas on screen is the ACTIVE workspace. Its blocks live in the usual stores and are saved with
 * the rest of the app (abcai_dataset_v1, which also records whose blocks they are); the others wait here.
 * Ids: "playground", "mission" (never kept) or "<chapter id>/<card id>".
 * Kept per workspace so a future student account can sync them (progress + projects) as they are.
 */

export const PLAYGROUND = 'playground'
export const MISSION = 'mission'
export const labWorkspaceId = (moduleId: string, stepId: string) => `${moduleId}/${stepId}`

export interface Viewport { x: number; y: number; zoom: number }

export interface Workspace {
  blocks: CanvasBlocks
  viewport?: Viewport
  updatedAt: number
}

interface WorkspaceState {
  activeId: string
  workspaces: Record<string, Workspace>
  /** Labs the kid pressed "Let's do it!" on: they open on their canvas, not the big reading view. */
  started: Record<string, true>

  /** Keep a workspace that is going off screen. */
  put: (id: string, blocks: CanvasBlocks, viewport?: Viewport) => void
  setActive: (id: string) => void
  setViewport: (id: string, viewport: Viewport) => void
  remove: (id: string) => void
  markStarted: (id: string) => void
}

/** A full localStorage must not throw out of set() (the kid would lose the switch); the in-memory state still works. */
const safeStorage = createJSONStorage(() => ({
  getItem: (k: string) => localStorage.getItem(k),
  setItem: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v)
    } catch {
      /* quota: the page's own save warns the kid */
    }
  },
  removeItem: (k: string) => localStorage.removeItem(k),
}))

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      activeId: PLAYGROUND,
      workspaces: {},
      started: {},
      put: (id, blocks, viewport) =>
        set((s) => {
          if (id === MISSION) return s
          const was = s.workspaces[id]
          return { workspaces: { ...s.workspaces, [id]: { blocks, viewport: viewport ?? was?.viewport, updatedAt: Date.now() } } }
        }),
      setActive: (id) => set({ activeId: id }),
      setViewport: (id, viewport) =>
        set((s) => {
          if (id === MISSION) return s
          const was = s.workspaces[id]
          return { workspaces: { ...s.workspaces, [id]: { blocks: was?.blocks ?? {}, updatedAt: was?.updatedAt ?? Date.now(), viewport } } }
        }),
      remove: (id) =>
        set((s) => {
          if (!s.workspaces[id]) return s
          const { [id]: _gone, ...rest } = s.workspaces
          return { workspaces: rest }
        }),
      markStarted: (id) => set((s) => (s.started[id] ? s : { started: { ...s.started, [id]: true } })),
    }),
    { name: 'abcai_workspaces_v1', version: 1, storage: safeStorage }
  )
)
