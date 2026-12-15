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
    <div className="my-3 rounded-2xl border border-violet-400/25 bg-white/[0.03] p-3">
      {/* Header: how far they are */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <p className="text-sm font-heading font-extrabold text-white">📝 Knowledge Check</p>
        <p className="text-[11px] font-heading font-bold text-white/55">
          {answered} of {questions.length} answered
        </p>
      </div>
      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden mb-3">
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-teal-400 transition-all duration-500"
          style={{ width: `${Math.round((answered / questions.length) * 100)}%` }}
        />
      </div>

      <ol className="flex flex-col gap-4">
        {questions.map((q, qi) => {
          const choice = picked[qi]
          const locked = choice !== null
          const correctIndex = q.options.findIndex((o) => o.correct)
          const gotIt = locked && q.options[choice].correct
          return (
            <li key={qi}>
              <p className="text-[13px] font-heading font-bold text-white leading-snug mb-2">
                {qi + 1}. {q.question}
              </p>
              <div className="flex flex-col gap-1.5">
                {q.options.map((o, oi) => {
                  const isChoice = choice === oi
                  const tone = !locked
                    ? 'border-white/15 bg-white/5 text-white/85 hover:bg-white/10 hover:border-violet-300/50'
                    : o.correct
                    ? 'border-teal-300/70 bg-teal-500/20 text-white'
                    : isChoice
                    ? 'border-rose-400/70 bg-rose-500/20 text-white'
                    : 'border-white/10 bg-white/[0.03] text-white/40'
                  return (
                    <button
                      key={oi}
                      disabled={locked}
                      onClick={() => setPicked((p) => p.map((v, i) => (i === qi ? oi : v)))}
                      className={`min-h-[44px] w-full flex items-center gap-2 px-3 py-2 rounded-xl border text-left text-[13px] font-body leading-snug transition-colors disabled:cursor-default ${tone}`}
                    >
                      <span className="w-5 flex-shrink-0 text-center">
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
                  className={`mt-2 px-3 py-2 rounded-xl text-xs font-body leading-relaxed border ${
                    gotIt ? 'bg-teal-500/10 border-teal-400/30 text-teal-50' : 'bg-rose-500/10 border-rose-400/30 text-rose-50'
                  }`}
                >
                  <span className="font-heading font-bold">
                    {gotIt ? '✅ Correct! ' : `❌ Not quite. The answer is “${q.options[correctIndex].text}”. `}
                  </span>
                  {q.explain}
                </div>
              )}
            </li>
          )
        })}
      </ol>

      {allDone && (
        <div className="mt-4 p-3 rounded-xl text-center bg-gradient-to-r from-violet-500/20 to-teal-500/20 border border-teal-300/30">
          <p className="text-sm font-heading font-extrabold text-white">
            {right === questions.length ? '🌟 Perfect score!' : '🎉 Well done!'} You got {right} of {questions.length} right.
          </p>
          <button
            onClick={() => setPicked(questions.map(() => null))}
            className="mt-2 min-h-[40px] px-4 rounded-xl text-xs font-heading font-bold text-white bg-white/10 hover:bg-white/20 border border-white/15"
          >
            🔁 Try again
          </button>
        </div>
      )}
    </div>
  )
}
