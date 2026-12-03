'use client'

import { useJourney } from '@/store/useOnboardingStore'
import { MISSION_TOTAL } from '@/lib/missions/missions'

const STEPS = [
  { key: 'video', icon: '🎬', label: 'Watch video' },
  { key: 'tour', icon: '🧭', label: 'Getting Started' },
  { key: 'missions', icon: '🎯', label: `${MISSION_TOTAL} Missions` },
] as const

/**
 * The 3 steps before the curriculum, shown the same way everywhere (welcome card,
 * tour finish, curriculum, Start Here) so kids always know what comes next.
 * `at` forces the current step (e.g. the welcome card is always step 1).
 */
export default function JourneySteps({ at, compact = false }: { at?: 'video' | 'tour' | 'missions'; compact?: boolean }) {
  const j = useJourney()
  const doneMap = { video: j.videoSeen || j.tourDone, tour: j.tourDone, missions: j.allMissions }
  const current = at ?? (j.step === 'ready' ? null : j.step)
  const currentIdx = STEPS.findIndex((s) => s.key === current)

  return (
    <ol className={`flex items-center justify-center flex-wrap ${compact ? 'gap-1' : 'gap-1.5'} font-heading`}>
      {STEPS.map((s, i) => {
        const isCurrent = i === currentIdx
        const isDone = !isCurrent && (currentIdx === -1 || i < currentIdx || doneMap[s.key])
        return (
          <li key={s.key} className="flex items-center gap-1">
            <span
              className={`flex items-center gap-1 rounded-full border ${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'} ${
                isCurrent
                  ? 'bg-cyan-500/20 border-cyan-300/60 text-cyan-50 font-bold'
                  : isDone
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                    : 'bg-white/5 border-white/10 text-white/50'
              }`}
            >
              <span>{isDone ? '✓' : `${i + 1}`}</span>
              <span>{s.icon} {s.label}</span>
            </span>
            <span className={`text-white/30 ${compact ? 'text-[10px]' : 'text-xs'}`}>→</span>
          </li>
        )
      })}
      <li>
        <span
          className={`flex items-center gap-1 rounded-full border ${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'} ${
            currentIdx === -1 ? 'bg-violet-500/20 border-violet-300/50 text-violet-50 font-bold' : 'bg-white/5 border-white/10 text-white/50'
          }`}
        >
          🧠 Curriculum
        </span>
      </li>
    </ol>
  )
}
