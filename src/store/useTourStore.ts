import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useCurriculumStore } from './useCurriculumStore'
import { useUIStore } from './useUIStore'

/** The lessons as they were before the tour clicked around in them. */
export interface LessonsSnapshot {
  moduleId: string
  stepIndex: number
  completed: string[]
}

export type TourStatus = 'unseen' | 'active' | 'done' | 'skipped'

interface TourState {
  status: TourStatus
  stepIndex: number
  /** Snapshot taken when the current step started (block ids, zoom, …). */
  baseline: { step: number; data: unknown } | null
  /** The switch + bulb the kid built during the tour, so later steps point at them. */
  refs: { switchId?: string; bulbId?: string; lessons?: LessonsSnapshot }
  /** Set when the tour just finished, to show the celebration card once. */
  justFinished: boolean

  start: () => void
  next: (totalSteps: number) => void
  skipTour: () => void
  setBaseline: (step: number, data: unknown) => void
  setRef: (key: 'switchId' | 'bulbId', id: string) => void
  saveLessons: (snap: LessonsSnapshot) => void
  dismissFinish: () => void
}

/** Put the lessons back where the kid had them: the tour's visit to Chapter 2 leaves no trace. */
function restoreLessons(snap?: LessonsSnapshot) {
  if (!snap) return
  const cur = useCurriculumStore.getState()
  useCurriculumStore.setState({ completedStepIds: snap.completed })
  if (cur.currentModuleId !== snap.moduleId || cur.currentStepIndex !== snap.stepIndex) cur.openModule(snap.moduleId, snap.stepIndex)
}

export const useTourStore = create<TourState>()(
  persist(
    (set) => ({
      status: 'unseen',
      stepIndex: 0,
      baseline: null,
      refs: {},
      justFinished: false,

      start: () => {
        // The tour begins on a calm canvas; it asks them to open the Curriculum themselves (step 7).
        useUIStore.setState({ curriculumCollapsed: true })
        set({ status: 'active', stepIndex: 0, baseline: null, refs: {}, justFinished: false })
      },

      next: (totalSteps) =>
        set((s) => {
          const nextIndex = s.stepIndex + 1
          if (nextIndex >= totalSteps) {
            restoreLessons(s.refs.lessons)
            return { status: 'done', stepIndex: 0, baseline: null, justFinished: true, refs: { ...s.refs, lessons: undefined } }
          }
          return { stepIndex: nextIndex, baseline: null }
        }),

      skipTour: () =>
        set((s) => {
          restoreLessons(s.refs.lessons)
          useUIStore.getState().setCanvasTool('select') // never leave them stuck on the ✋ Hand tool
          return { status: 'skipped', stepIndex: 0, baseline: null, refs: { ...s.refs, lessons: undefined } }
        }),

      setBaseline: (step, data) => set({ baseline: { step, data } }),

      setRef: (key, id) => set((s) => ({ refs: { ...s.refs, [key]: id } })),

      // Only the first snapshot counts (a reload mid-step must not overwrite it with the tour's own clicks).
      saveLessons: (snap) => set((s) => (s.refs.lessons ? s : { refs: { ...s.refs, lessons: snap } })),

      dismissFinish: () => set({ justFinished: false }),
    }),
    {
      name: 'abcai_tour_v1',
      partialize: (s) => ({
        status: s.status,
        stepIndex: s.stepIndex,
        baseline: s.baseline,
        refs: s.refs,
      }),
    }
  )
)
