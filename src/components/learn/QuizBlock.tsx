'use client'

import { useMemo, useState } from 'react'

/**
 * A "Check your understanding" quiz, written inside a card as a ```quiz fence:
 *
 *   Q: Which of these is an example of AI?
 *   - An ordinary light switch        (wrong option)
 *   * A system trained to recognise cats   (the right one)
 *   = It does a task that normally needs human intelligence.   (one-line explanation)
 *
 * Kids tap an answer and get ✅ / ❌ straight away with the explanation. Formative only:
 * nothing is stored, nothing blocks Next, and "Try again" starts over.
 */

interface Question {
  question: string
  options: { text: string; correct: boolean }[]
  explain: string
}

export function parseQuiz(content: string): Question[] {
  const out: Question[] = []
  let cur: Question | null = null
  const push = () => {
    if (cur && cur.options.length >= 2 && cur.options.some((o) => o.correct)) out.push(cur)
  }
  for (const raw of content.split('\n')) {
    const line = raw.trim()
    if (line.startsWith('Q:')) {
      push()
      cur = { question: line.slice(2).trim(), options: [], explain: '' }
    } else if (!cur) {
      continue
    } else if (line.startsWith('* ')) {
      cur.options.push({ text: line.slice(2).trim(), correct: true })
    } else if (line.startsWith('- ')) {
      cur.options.push({ text: line.slice(2).trim(), correct: false })
    } else if (line.startsWith('= ')) {
      cur.explain = line.slice(2).trim()
    }
  }
  push()
  return out
}

export default function QuizBlock({ content }: { content: string }) {
  const questions = useMemo(() => parseQuiz(content), [content])
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null))

  if (questions.length === 0) return null

  const answered = picked.filter((p) => p !== null).length
  const right = picked.filter((p, qi) => p !== null && questions[qi].options[p].correct).length
  const allDone = answered === questions.length

  return (
    <div className="mt-4 mb-2">
      {/* Header: how far they are */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-heading font-extrabold text-white">📝 Knowledge Check</p>
        <span className="px-2 py-0.5 rounded-full text-[11px] font-heading font-bold text-white/70 bg-white/10">
          {answered} / {questions.length} answered
        </span>
      </div>
      <div className="h-1.5 mt-2 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-teal-400 transition-all duration-500"
          style={{ width: `${Math.round((answered / questions.length) * 100)}%` }}
        />
      </div>

      {/* One box per question, so each question, its answers and its feedback read as one unit */}
      <ol className="mt-4 flex flex-col gap-4">
        {questions.map((q, qi) => {
          const choice = picked[qi]
          const locked = choice !== null
          const correctIndex = q.options.findIndex((o) => o.correct)
          const gotIt = locked && q.options[choice].correct
          return (
            <li key={qi} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
              <p className="text-[11px] font-heading font-bold uppercase tracking-wider text-violet-300">
                Question {qi + 1} of {questions.length}
              </p>
              <p className="mt-1 text-[13.5px] font-heading font-bold text-white leading-snug">{q.question}</p>

              <div className="mt-3 flex flex-col gap-2">
                {q.options.map((o, oi) => {
                  const isChoice = choice === oi
                  const tone = !locked
                    ? 'border-white/15 bg-white/5 text-white/85 hover:bg-white/10 hover:border-violet-300/50'
                    : o.correct
                    ? 'border-teal-300/70 bg-teal-500/20 text-white'
                    : isChoice
                    ? 'border-rose-400/70 bg-rose-500/20 text-white'
                    : 'border-white/[0.06] bg-transparent text-white/35'
                  return (
                    <button
                      key={oi}
                      disabled={locked}
                      onClick={() => setPicked((p) => p.map((v, i) => (i === qi ? oi : v)))}
                      className={`min-h-[44px] w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left text-[13px] font-body leading-snug transition-colors disabled:cursor-default ${tone}`}
                    >
                      <span
                        className={`w-6 h-6 flex-shrink-0 flex items-center justify-center rounded-full text-[11px] font-heading font-bold ${
                          locked && (o.correct || isChoice) ? '' : 'bg-white/10 text-white/70'
                        }`}
                      >
                        {locked && o.correct ? '✅' : locked && isChoice ? '❌' : String.fromCharCode(65 + oi)}
                      </span>
                      <span>{o.text}</span>
                    </button>
                  )
                })}
              </div>

              {locked && (
                <div
                  role="status"
                  className={`mt-3 px-3 py-2.5 rounded-xl border ${
                    gotIt ? 'bg-teal-500/10 border-teal-400/30' : 'bg-rose-500/10 border-rose-400/30'
                  }`}
                >
                  <p className={`text-[13px] font-heading font-extrabold ${gotIt ? 'text-teal-200' : 'text-rose-200'}`}>
                    {gotIt ? '✅ Correct!' : '❌ Not quite.'}
                  </p>
                  {!gotIt && (
                    <p className="mt-0.5 text-xs font-body text-white/85">
                      The answer is <span className="font-bold text-white">{q.options[correctIndex].text}</span>.
                    </p>
                  )}
                  {q.explain && <p className="mt-1 text-xs font-body leading-relaxed text-white/70">{q.explain}</p>}
                </div>
              )}
            </li>
          )
        })}
      </ol>

      {allDone && (
        <div className="mt-4 p-4 rounded-2xl text-center bg-gradient-to-r from-violet-500/20 to-teal-500/20 border border-teal-300/30">
          <p className="text-2xl">{right === questions.length ? '🌟' : '🎉'}</p>
          <p className="mt-1 text-sm font-heading font-extrabold text-white">
            {right === questions.length ? 'Perfect score!' : 'Well done!'} You got {right} of {questions.length} right.
          </p>
          <button
            onClick={() => setPicked(questions.map(() => null))}
            className="mt-3 min-h-[40px] px-4 rounded-xl text-xs font-heading font-bold text-white bg-white/10 hover:bg-white/20 border border-white/15"
          >
            🔁 Try again
          </button>
        </div>
      )}
    </div>
  )
}
