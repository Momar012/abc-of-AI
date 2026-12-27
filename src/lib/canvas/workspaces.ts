import { CURRICULUM } from '@/data/curriculum'
import { useCurriculumStore } from '@/store/useCurriculumStore'
import { useMissionStore } from '@/store/useMissionStore'
import { useTourStore } from '@/store/useTourStore'
import { useWorkspaceStore, PLAYGROUND, MISSION, labWorkspaceId } from '@/store/useWorkspaceStore'
import { hasBlocks, loadCanvas, snapshotCanvas } from './canvasBackup'

/** Lab and Challenge cards build on their own canvas; everything else uses the Playground. */
export function workspaceForCard(moduleId: string, stepIndex: number): string {
  const m = CURRICULUM.find((x) => x.id === moduleId)
  const step = m?.steps[stepIndex]
  return m && step && (step.type === 'lab' || step.type === 'challenge') ? labWorkspaceId(m.id, step.id) : PLAYGROUND
}

/** Which canvas should be on screen now. A mission has its own empty one. */
export function desiredWorkspace(): string {
  if (useMissionStore.getState().activeId) return MISSION
  const c = useCurriculumStore.getState()
  return workspaceForCard(c.currentModuleId, c.currentStepIndex)
}

/** The canvas on screen is put away under its workspace, and `id`'s canvas comes out (empty if new). */
export function switchWorkspace(id: string) {
  const ws = useWorkspaceStore.getState()
  if (ws.activeId === id) return
  if (ws.activeId !== MISSION) ws.put(ws.activeId, snapshotCanvas())
  // A mission's blocks are never kept (missions tidy them up themselves).
  ws.remove(MISSION)
  ws.setActive(id)
  loadCanvas(useWorkspaceStore.getState().workspaces[id]?.blocks ?? {})
}

/** Does this workspace have blocks (the one on screen counts its live blocks)? */
export function workspaceHasBlocks(id: string) {
  const ws = useWorkspaceStore.getState()
  return ws.activeId === id ? hasBlocks(snapshotCanvas()) : hasBlocks(ws.workspaces[id]?.blocks)
}

/**
 * After the saved canvas is loaded: `liveOwner` is the workspace those blocks belong to (saved with them;
 * older saves had one canvas, which becomes the Playground). If the page closed in the half second between a
 * switch and the next save, the active workspace is not the one on screen: put them right.
 */
export function reconcileWorkspace(liveOwner: string | undefined) {
  const owner = liveOwner ?? PLAYGROUND
  const ws = useWorkspaceStore.getState()
  if (ws.activeId === owner) return
  // The switch already filed the owner's blocks; only file them now if it didn't get that far.
  if (owner !== MISSION && !ws.workspaces[owner]) ws.put(owner, snapshotCanvas())
  loadCanvas(ws.workspaces[ws.activeId]?.blocks ?? {})
}

/**
 * Keep the canvas in step with the card the kid is on. Runs straight away and on every change (as the
 * store changes, before React renders, so a lab's checklist only ever sees its own canvas).
 * The Getting Started tour builds and then turns the cards, so the canvas waits until it is over.
 */
export function startWorkspaceSync(): () => void {
  const sync = () => {
    if (useTourStore.getState().status === 'active') return
    switchWorkspace(desiredWorkspace())
  }
  sync()
  const offs = [
    useCurriculumStore.subscribe((s, p) => {
      if (s.currentModuleId !== p.currentModuleId || s.currentStepIndex !== p.currentStepIndex) sync()
    }),
    useMissionStore.subscribe((s, p) => {
      if (s.activeId !== p.activeId) sync()
    }),
    useTourStore.subscribe((s, p) => {
      if (s.status !== p.status) sync()
    }),
  ]
  return () => offs.forEach((off) => off())
}
