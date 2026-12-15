import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CURRICULUM } from '@/data/curriculum'

interface CurriculumState {
  currentModuleId: string
  currentStepIndex: number
  completedStepIds: string[]
  /** The card each chapter was left on, so going back to a chapter resumes there. */
  lastStepByModule: Record<string, number>
  /** Chapters finished through Next Chapter / Finish (each one is celebrated once). */
  completedChapters: string[]
  panelWidth: number

  goToStep: (index: number) => void
  nextStep: (totalSteps: number) => void
  prevStep: () => void
  markStepComplete: (stepId: string) => void
  setModule: (moduleId: string) => void
  /** Switch chapter, remembering the card we were on in the old one. */
  openModule: (moduleId: string, stepIndex: number) => void
  completeChapter: (moduleId: string) => void
  resetModule: (moduleId: string) => void
  setPanelWidth: (w: number) => void
}

export const useCurriculumStore = create<CurriculumState>()(
  persist(
    (set) => ({
      // New students start at the beginning of the book (saved progress keeps its own place).
      currentModuleId: CURRICULUM[0]?.id ?? 'ch1-teach-an-ai',
      currentStepIndex: 0,
      completedStepIds: [],
      lastStepByModule: {},
      completedChapters: [],
      // 240 was too narrow on a Chromebook: lab steps and checks wrapped almost one word a line.
      panelWidth: 300,

      goToStep: (index) => set({ currentStepIndex: index }),

      nextStep: (totalSteps) =>
        set((s) => ({
          currentStepIndex: Math.min(s.currentStepIndex + 1, totalSteps - 1),
        })),

      prevStep: () =>
        set((s) => ({
          currentStepIndex: Math.max(s.currentStepIndex - 1, 0),
        })),

      markStepComplete: (stepId) =>
        set((s) => ({
          completedStepIds: s.completedStepIds.includes(stepId)
            ? s.completedStepIds
            : [...s.completedStepIds, stepId],
        })),

      setModule: (moduleId) =>
        set({ currentModuleId: moduleId }),

      openModule: (moduleId, stepIndex) =>
        set((s) => ({
          lastStepByModule: { ...s.lastStepByModule, [s.currentModuleId]: s.currentStepIndex },
          currentModuleId: moduleId,
          currentStepIndex: stepIndex,
        })),

      resetModule: (moduleId) =>
        set({ currentModuleId: moduleId, currentStepIndex: 0, completedStepIds: [] }),

      completeChapter: (moduleId) =>
        set((s) => (s.completedChapters.includes(moduleId) ? s : { completedChapters: [...s.completedChapters, moduleId] })),

      setPanelWidth: (w) => set({ panelWidth: w }),
    }),
    {
      name: 'abcai_curriculum_v1',
      version: 1,
      // v0 started at 240px: widen anyone still that narrow once (the page re-clamps to the screen).
      migrate: (old) => {
        const s = old as Partial<CurriculumState>
        return { ...s, lastStepByModule: s.lastStepByModule ?? {}, completedChapters: s.completedChapters ?? [], panelWidth: Math.max(s.panelWidth ?? 300, 300) } as CurriculumState
      },
      partialize: (s) => ({
        currentModuleId: s.currentModuleId,
        currentStepIndex: s.currentStepIndex,
        completedStepIds: s.completedStepIds,
        lastStepByModule: s.lastStepByModule,
        completedChapters: s.completedChapters,
        panelWidth: s.panelWidth,
      }),
    }
  )
)
