import { MISSION_TOTAL } from './missions'
import { POINTS_PER_MISSION } from '@/store/useMissionStore'

/** The most points a kid can earn: 10 per mission × the number of missions. */
export const MAX_POINTS = MISSION_TOTAL * POINTS_PER_MISSION

/** Milestones: each one gets a full-screen celebration the first time a kid reaches it. */
export interface Milestone {
  id: string
  emoji: string
  title: string
  text: string
  /** Reached when total points ≥ points, or when this many missions are done. */
  points?: number
  missions?: number
  /** The big end-of-missions celebration. */
  grand?: boolean
}

export const MILESTONES: Milestone[] = [
  { id: 'points-20', points: 20, emoji: '🌟', title: 'Rising Star!', text: 'You earned 20 XP! You can find blocks and open their settings like a pro.' },
  {
    id: 'all-missions',
    missions: MISSION_TOTAL,
    emoji: '🎉',
    title: 'Congratulations!',
    text: `You finished all ${MISSION_TOTAL} missions. You know your tools now: you're an ABITA Pro, and you earned the 🎯 Mission Master badge!`,
    grand: true,
  },
  { id: 'points-max', points: MAX_POINTS, emoji: '👑', title: 'Perfect Score!', text: `All ${MAX_POINTS} XP! Every mission done without needing a single hint.`, grand: true },
]

export const isReached = (m: Milestone, points: number, done: number) =>
  (m.points !== undefined && points >= m.points) || (m.missions !== undefined && done >= m.missions)

/** The best title reached so far (the kid's rank). */
export function currentRank(points: number, done: number) {
  const reached = MILESTONES.filter((m) => m.points !== undefined && isReached(m, points, done))
  return reached.at(-1) ?? null
}

/** The next points goal, if any. */
export const nextGoal = (points: number) => MILESTONES.find((m) => m.points !== undefined && points < m.points) ?? null
