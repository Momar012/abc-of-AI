import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useTourStore } from './useTourStore'
import { useMissionStore, totalPoints } from './useMissionStore'
import { useUIStore } from './useUIStore'
import { MISSIONS, MISSION_TOTAL, activeResults, doneCount } from '@/lib/missions/missions'
import { useCurriculumStore } from './useCurriculumStore'
import { CURRICULUM } from '@/data/curriculum'
import { skipContents } from '@/lib/curriculum/contents'

/**
 * The Getting Started journey: welcome video → Getting Started tour → missions → curriculum.
 * Shown as a floating checklist on the playground. Only the video flag and the checklist's
 * own UI state live here; tour and mission progress are read from their own stores.
 */
interface OnboardingState {
  videoSeen: boolean
  /** Checklist expanded (true) or shrunk to the small 🚀 pill (false). */
  checklistOpen: boolean
  /** Kid closed the checklist after finishing everything (reopen from the 🧭 Guide menu). */
  checklistHidden: boolean
  /** Bumped when the checklist closes, so the 🧭 Guide button glows once to show where it went. */
  guideHintAt: number
  /** Which video the big popup is showing (opened from the checklist), or null when closed. */
  videoOpen: null | 'welcome' | 'why'
  markVideoSeen: () => void
  setChecklistOpen: (open: boolean) => void
  hideChecklist: () => void
  /** Bring the checklist back, expanded. */
  showChecklist: () => void
  openVideo: (which?: 'welcome' | 'why') => void
  closeVideo: () => void
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      videoSeen: false,
      checklistOpen: true,
      checklistHidden: false,
      videoOpen: null,
      guideHintAt: 0,
      markVideoSeen: () => set({ videoSeen: true }),
      setChecklistOpen: (open) => set({ checklistOpen: open }),
      hideChecklist: () => set({ checklistHidden: true, guideHintAt: Date.now() }),
      showChecklist: () => set({ checklistHidden: false, checklistOpen: true }),
      openVideo: (which = 'welcome') => set({ videoOpen: which, videoSeen: true }),
      closeVideo: () => set({ videoOpen: null }),
    }),
    {
      name: 'abcai_onboarding_v1',
      partialize: (s) => ({ videoSeen: s.videoSeen, checklistOpen: s.checklistOpen, checklistHidden: s.checklistHidden }),
    }
  )
)

/** Show the curriculum panel (it may be collapsed to the 🧠 icon). */
export function openCurriculum() {
  const ui = useUIStore.getState()
  if (ui.curriculumCollapsed) ui.toggleCurriculumPanel()
}

/**
 * Missions done → hand the kid over to the curriculum: open the panel on Chapter 0, slide 1.
 * (Always, even if Mission 5 already clicked through some slides of Chapter 2.)
 */
export function startCurriculum() {
  const cur = useCurriculumStore.getState()
  if (CURRICULUM[0]) {
    cur.setModule(CURRICULUM[0].id)
    cur.goToStep(0)
  }
  skipContents() // they're starting now: straight to card 1, not the Contents
  openCurriculum()
  useOnboardingStore.getState().hideChecklist()
  useUIStore.getState().addToast('🧠 Your curriculum is open on the left. Start with the first card!', 'success')
}

/** (Re)start the Getting Started tour from anywhere. */
export function replayTour() {
  useMissionStore.getState().quit()
  useTourStore.getState().start()
}

/** The first mission not yet done, or null when all are done. */
export function nextMission(results: Record<string, unknown>) {
  return MISSIONS.find((m) => !results[m.id]) ?? null
}

/** Live progress through the 3 Getting Started steps. */
export function useJourney() {
  const videoSeen = useOnboardingStore((s) => s.videoSeen)
  const tourStatus = useTourStore((s) => s.status)
  const results = useMissionStore((s) => s.results)
  const tourDone = tourStatus === 'done'
  const missionsDone = doneCount(results)
  const allMissions = missionsDone >= MISSION_TOTAL
  // Kids who already did the tour aren't sent back to the video.
  const step: 'video' | 'tour' | 'missions' | 'ready' =
    !tourDone ? (videoSeen ? 'tour' : 'video') : !allMissions ? 'missions' : 'ready'
  const stepsDone = (videoSeen || tourDone ? 1 : 0) + (tourDone ? 1 : 0) + (allMissions ? 1 : 0)
  return { videoSeen, tourDone, tourStatus, results, missionsDone, allMissions, xp: totalPoints(activeResults(results)), step, stepsDone }
}
