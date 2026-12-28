'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { ProductWindow, ScaledStage } from './productParts'
import { Cursor, DragGhost, Kf, XY, cursorAt } from './demoCursor'

/*
 * "Learn. Build. Challenge." played out with one real Chapter 5 thread, in the app's own look:
 *   1. Learn: the big reader shows "🏷️ What Is a Label?"; Next opens Guided Lab 2; the child presses "Let's do it! 🚀"
 *   2. Guided lab: the guide's steps tick by themselves as the child builds the Cat/Dog labelled dataset
 *   3. Challenge: Cars and Bikes, no steps; the child builds it alone (with one slip, noticed and fixed)
 * A cursor plays the child. Plays only while on screen; with reduced motion each pill shows its finished scene.
 */

const W = 1040
const H = 520
const PANEL = 300 // guide / challenge brief, in scenes 2 and 3
const TICK = 50

/* ───────────────────────── scene timings (ms) ───────────────────────── */

const DUR = [5200, 10800, 12200]
const STARTS = [0, DUR[0], DUR[0] + DUR[1]]
const CYCLE = DUR[0] + DUR[1] + DUR[2]
const FADE = 350

const STEPS = [
  { n: '01', title: 'Learn', help: 'Understand the idea' },
  { n: '02', title: 'Guided lab', help: 'Build it, step by step' },
  { n: '03', title: 'Challenge', help: 'Solve it alone' },
]

/* ───────────────────────── shared canvas layout (canvas-local coords) ───────────────────────── */

const MENU = ['🏷️ Labelled', '🤖 Image Model', '🧪 Test']
const CHIP_W = 120
const menuAt = (i: number): XY => [24 + i * (CHIP_W + 9) + CHIP_W / 2, 38]
const bankAt = (i: number): XY => [82 + i * 56, 134]
const slotAt = (label: number, k: number): XY => [(label === 0 ? 84 : 404) + k * 52, 340]
const LABEL_ADD: XY = [262, 238]
const INPUT: XY = [200, 404]
const SAVE: XY = [433, 404]
const toStage = ([x, y]: XY): XY => [x + PANEL, y]

type Item = { emoji: string; label: 0 | 1 }
type Move = { item: number; to: { label: 0 | 1; k: number }; start: number; end: number }
type Placement = { where: 'bank' } | { where: 'air' } | { where: 'slot'; label: 0 | 1; k: number }

function placementAt(moves: Move[], item: number, s: number): Placement {
  let p: Placement = { where: 'bank' }
  for (const m of moves) {
    if (m.item !== item) continue
    if (s >= m.end) p = { where: 'slot', ...m.to }
    else if (s >= m.start) return { where: 'air' }
  }
  return p
}

/* ── Scene 2 (guided lab): Cat / Dog ── */
const PETS: Item[] = [
  { emoji: '🐱', label: 0 },
  { emoji: '🐶', label: 1 },
  { emoji: '🐶', label: 1 },
  { emoji: '🐱', label: 0 },
  { emoji: '🐱', label: 0 },
  { emoji: '🐶', label: 1 },
  { emoji: '🐱', label: 0 },
  { emoji: '🐶', label: 1 },
]
const LAB = {
  block: { start: 400, end: 1100 },
  labelClicks: [1650, 2000],
  picStart: 2300,
  check: [5700, 6300],
  typeStart: 6800,
  name: 'CatDog Dataset',
  saveClick: 8350,
  done: 8650,
}
const labMoves: Move[] = PETS.map((p, i) => {
  const k = PETS.slice(0, i).filter((q) => q.label === p.label).length
  const start = LAB.picStart + i * 410
  return { item: i, to: { label: p.label, k }, start, end: start + 330 }
})
const LAB_STEPS = ['Add a Labelled block', 'Make labels: Cat, Dog', 'Sort every picture', 'Save the dataset']
const labTypeEnd = LAB.typeStart + LAB.name.length * 50
const labStepDone = [LAB.block.end, LAB.labelClicks[1], labMoves[labMoves.length - 1].end, LAB.saveClick + 80]

/* ── Scene 3 (challenge): Car / Bike, with one slip ── */
const VEHICLES: Item[] = [
  { emoji: '🚗', label: 0 },
  { emoji: '🏍️', label: 1 },
  { emoji: '🚗', label: 0 },
  { emoji: '🏍️', label: 1 },
  { emoji: '🚗', label: 0 },
  { emoji: '🏍️', label: 1 },
  { emoji: '🚗', label: 0 },
  { emoji: '🏍️', label: 1 },
]
const CH = {
  think: [0, 1300],
  block: { start: 1300, end: 2000 },
  labelClicks: [2500, 2850],
  typeStart: 8100,
  name: 'TrafficCarBike',
  saveClick: 9250,
  done: 9600,
}
const chMoves: Move[] = [
  { item: 0, to: { label: 0, k: 0 }, start: 3200, end: 3530 },
  { item: 1, to: { label: 1, k: 0 }, start: 3610, end: 3940 },
  { item: 2, to: { label: 0, k: 1 }, start: 4020, end: 4350 },
  { item: 3, to: { label: 0, k: 2 }, start: 4430, end: 4760 }, // the slip: a bike dropped into Car…
  { item: 3, to: { label: 1, k: 1 }, start: 5400, end: 5750 }, // …noticed, and moved to Bike
  { item: 4, to: { label: 0, k: 2 }, start: 5950, end: 6280 },
  { item: 5, to: { label: 1, k: 2 }, start: 6360, end: 6690 },
  { item: 6, to: { label: 0, k: 3 }, start: 6770, end: 7100 },
  { item: 7, to: { label: 1, k: 3 }, start: 7180, end: 7510 },
]
const chTypeEnd = CH.typeStart + CH.name.length * 50

/* ───────────────────────── cursor paths ───────────────────────── */

const READ = { lines: [400, 1300, 2000] }

function slotPos(p: { label: 0 | 1; k: number }) {
  return slotAt(p.label, p.k)
}
function movesKfs(moves: Move[]): Kf[] {
  const k: Kf[] = []
  for (const m of moves) {
    // where the item was picked up from: the bank, or the slot it was in
    const prev = moves.filter((x) => x.item === m.item && x.end <= m.start).pop()
    const from = prev ? slotPos(prev.to) : bankAt(m.item)
    k.push({ t: m.start, at: toStage(from) }, { t: m.end, at: toStage(slotPos(m.to)) })
  }
  return k
}

const KFS: Kf[][] = ([
  // 1. reader: no cursor (the child is reading)
  [{ t: 0, at: [880, 300] }],
  // 2. guided lab
  [
    { t: 0, at: toStage([560, 470]) },
    { t: LAB.block.start, at: toStage(menuAt(0)) },
    { t: LAB.block.end, at: toStage([370, 300]) },
    { t: LAB.labelClicks[0] - 120, at: toStage(LABEL_ADD) },
    { t: LAB.labelClicks[1] + 100, at: toStage(LABEL_ADD) },
    ...movesKfs(labMoves),
    { t: LAB.check[0], at: toStage([380, 340]) },
    { t: LAB.check[1], at: toStage([380, 340]) },
    { t: LAB.typeStart - 150, at: toStage(INPUT) },
    { t: labTypeEnd, at: toStage(INPUT) },
    { t: LAB.saveClick - 120, at: toStage(SAVE) },
    { t: DUR[1] - 500, at: toStage([560, 470]) },
    { t: DUR[1], at: toStage([560, 470]) },
  ],
  // 3. challenge: a little thinking, then it alone
  [
    { t: 0, at: toStage([400, 300]) },
    { t: 500, at: toStage([440, 280]) },
    { t: 1000, at: toStage([380, 300]) },
    { t: CH.block.start, at: toStage(menuAt(0)) },
    { t: CH.block.end, at: toStage([370, 300]) },
    { t: CH.labelClicks[0] - 120, at: toStage(LABEL_ADD) },
    { t: CH.labelClicks[1] + 100, at: toStage(LABEL_ADD) },
    ...movesKfs(chMoves),
    { t: CH.typeStart - 150, at: toStage(INPUT) },
    { t: chTypeEnd, at: toStage(INPUT) },
    { t: CH.saveClick - 120, at: toStage(SAVE) },
    { t: DUR[2] - 500, at: toStage([560, 470]) },
    { t: DUR[2], at: toStage([560, 470]) },
  ],
] as Kf[][]).map((k) => k.sort((a, b) => a.t - b.t))

const CLICKS = [
  [],
  [...LAB.labelClicks, LAB.typeStart - 100, LAB.saveClick],
  [...CH.labelClicks, CH.typeStart - 100, CH.saveClick],
]

/* ───────────────────────── small pieces ───────────────────────── */

function Tile({ emoji, tint = 'bg-white/[0.07]', ring = '' }: { emoji: string; tint?: string; ring?: string }) {
  return <div className={`flex h-11 w-11 items-center justify-center rounded-lg text-[22px] ${tint} ${ring}`}>{emoji}</div>
}

function Tick({ done, n }: { done: boolean; n: number }) {
  return (
    <span
      className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors duration-300 ${
        done ? 'bg-teal-300 text-[#14123a]' : 'bg-white/10 text-white/50'
      }`}
    >
      {done ? '✓' : n}
    </span>
  )
}

const show = (on: boolean) => ({ opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(6px)', transition: 'opacity .35s, transform .35s' })

/* ───────────────────────── 1. Learn: the big reader ───────────────────────── */

function ReaderScene({ s }: { s: number }) {
  const line = (i: number) => show(s >= READ.lines[i])
  const example = (emoji: string, label: string, tint: string, i: number) => (
    <div style={line(i)} className="flex items-center gap-4 rounded-2xl bg-white/[0.04] px-5 py-4 ring-1 ring-white/[0.08]">
      <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white/[0.07] text-[34px]">{emoji}</div>
      <span className="text-[22px] text-white/40">→</span>
      <span className={`rounded-full px-4 py-1.5 text-[18px] font-extrabold ${tint}`}>🏷️ {label}</span>
    </div>
  )
  return (
    <div className="absolute inset-0 bg-[#100c26]">
      <div className="absolute left-0 right-0 top-[120px] text-center">
        <p className="inline-flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-[0.14em] text-teal-200">
          <span className="h-2 w-2 rounded-full bg-teal-300" />
          Learn
        </p>
        <h4 className="mt-2.5 font-heading text-[38px] font-extrabold leading-[1.15] tracking-tight text-white">What Is a Label?</h4>
        <p style={line(0)} className="mx-auto mt-4 max-w-[560px] text-[20px] leading-[1.55] text-white/75">
          A label is the correct answer for each example.
        </p>
        <div className="mt-9 flex justify-center gap-6">
          {example('🐱', 'Cat', 'bg-pink-400/20 text-pink-100', 1)}
          {example('🐶', 'Dog', 'bg-amber-300/20 text-amber-100', 2)}
        </div>
      </div>
    </div>
  )
}

/* ───────────────────────── 2 & 3. The canvas ───────────────────────── */

function Board({
  s,
  items,
  moves,
  labels,
  tints,
  blockAt,
  labelClicks,
  typeStart,
  name,
  saveClick,
  checking,
  slipItem,
}: {
  s: number
  items: Item[]
  moves: Move[]
  labels: [string, string]
  tints: [string, string]
  blockAt: number
  labelClicks: number[]
  typeStart: number
  name: string
  saveClick: number
  checking?: [number, number]
  slipItem?: number
}) {
  const block = s >= blockAt
  const typed = name.slice(0, Math.max(0, Math.min(name.length, Math.floor((s - typeStart) / 50))))
  const typing = s >= typeStart && typed.length < name.length
  const saved = s >= saveClick
  const sweep = checking && s >= checking[0] && s < checking[1]

  return (
    <div
      className="absolute inset-y-0 right-0"
      style={{ left: PANEL, backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
    >
      {/* block menu */}
      <div className="absolute left-[18px] top-[16px] flex gap-[9px] rounded-2xl bg-[#262262]/85 p-1.5 ring-1 ring-white/10">
        {MENU.map((m, i) => (
          <div
            key={m}
            className={`flex h-[32px] items-center justify-center whitespace-nowrap rounded-xl text-[12px] font-semibold ${
              i === 0 && s >= blockAt - 700 && s < blockAt ? 'bg-violet-500/40 text-white' : 'bg-white/[0.06] text-white/75'
            }`}
            style={{ width: CHIP_W }}
          >
            {m}
          </div>
        ))}
      </div>

      {/* data bank */}
      <div className="absolute left-[56px] top-[84px]">
        <div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/40">Pictures</div>
      </div>
      <div className="absolute left-[56px] top-[106px] flex gap-3 rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/[0.08]" style={{ width: items.length * 56 + 2 }}>
        {items.map((it, i) => (
          <div key={i} className="transition-opacity duration-200" style={{ opacity: placementAt(moves, i, s).where === 'bank' ? 1 : 0.15 }}>
            <Tile emoji={it.emoji} />
          </div>
        ))}
      </div>

      {/* the Labelled block */}
      <div style={show(block)}>
        <div className="absolute left-[40px] top-[186px] h-[250px] w-[660px] rounded-2xl bg-[#262262]/80 ring-1 ring-white/[0.12] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.7)]">
          <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 pb-2 pt-3">
            <span className="text-[16px]">🏷️</span>
            <span className="font-heading text-[15px] font-extrabold text-white/90">Labelled</span>
          </div>
        </div>
        {/* labels row */}
        <div className="absolute left-[56px] top-[226px] flex items-center gap-2">
          {labels.map((l, li) => (
            <span
              key={l}
              className="flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2.5 py-1 text-[12px] font-bold text-white/85"
              style={show(s >= labelClicks[li])}
            >
              <span className={`h-2 w-2 rounded-full ${li === 0 ? 'bg-pink-400' : 'bg-amber-300'}`} />
              {l}
            </span>
          ))}
        </div>
        {/* the two columns */}
        {labels.map((l, li) => (
          <div
            key={l}
            className={`absolute top-[270px] h-[100px] w-[308px] rounded-xl bg-white/[0.03] ring-1 transition-shadow duration-300 ${
              sweep ? 'ring-teal-300/50 shadow-[0_0_30px_-8px_rgba(45,212,191,0.5)]' : 'ring-white/[0.06]'
            }`}
            style={{ left: li === 0 ? 56 : 376, ...show(s >= labelClicks[li]) }}
          >
            <span className="absolute left-3 top-2 text-[11.5px] font-bold text-white/60">{l}</span>
          </div>
        ))}
        {/* save row */}
        <div className="absolute left-[56px] top-[386px] flex h-9 w-[300px] items-center rounded-lg bg-black/20 px-3 text-[13px] ring-1 ring-white/10">
          {typed ? <span className="text-white/90">{typed}</span> : <span className="text-white/30">Dataset name…</span>}
          {typing && <span className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-teal-300" />}
        </div>
        <div
          className={`absolute left-[368px] top-[386px] flex h-9 w-[130px] items-center justify-center rounded-lg text-[13px] font-bold transition-colors duration-300 ${
            saved ? 'bg-teal-300 text-[#14123a]' : 'bg-violet-500/50 text-white'
          }`}
        >
          {saved ? '✓ Saved' : '💾 Save Data'}
        </div>
      </div>

      {/* pictures that have landed */}
      {items.map((it, i) => {
        const p = placementAt(moves, i, s)
        if (p.where !== 'slot') return null
        const [x, y] = slotAt(p.label, p.k)
        const wrong = slipItem === i && p.label !== it.label
        return (
          <div key={i} className="absolute" style={{ left: x - 22, top: y - 22 }}>
            <Tile emoji={it.emoji} tint={wrong ? 'bg-rose-500/25' : tints[it.label]} ring={wrong ? 'ring-2 ring-rose-400' : ''} />
          </div>
        )
      })}
    </div>
  )
}

function GuideScene({ s }: { s: number }) {
  const done = (i: number) => s >= labStepDone[i]
  const count = labStepDone.filter((t) => s >= t).length
  const current = Math.min(count, LAB_STEPS.length - 1)
  return (
    <>
      <div className="absolute inset-y-0 left-0 space-y-2.5 border-r border-white/[0.07] bg-[#1d1a4a]/80 p-4" style={{ width: PANEL }}>
        <div className="px-1">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-violet-200/90">Guided Lab 2</div>
          <div className="mt-1 font-heading text-[19px] font-extrabold leading-tight text-white">🐱🐶 Build a Cat &amp; Dog Identifier</div>
        </div>
        <div className="rounded-2xl bg-white/[0.04] p-3.5 ring-1 ring-white/[0.08]">
          <div className="flex items-baseline">
            <span className="font-heading text-[13px] font-extrabold text-white/85">🧭 Build it</span>
            <span className="ml-auto text-[11.5px] font-bold text-teal-200/70">
              {count} of {LAB_STEPS.length}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
            <div className="h-full rounded-full bg-gradient-to-r from-teal-400 to-cyan-300 transition-[width] duration-500" style={{ width: `${(count / LAB_STEPS.length) * 100}%` }} />
          </div>
          <ol className="mt-2.5 space-y-1">
            {LAB_STEPS.map((t, i) => (
              <li
                key={t}
                className={`flex items-start gap-2.5 rounded-xl px-2 py-1 text-[12.5px] leading-snug transition-colors duration-300 ${
                  i === current && count < LAB_STEPS.length ? 'bg-teal-400/[0.1] ring-1 ring-teal-300/30' : ''
                }`}
              >
                <Tick done={done(i)} n={i + 1} />
                <span className={done(i) ? 'text-white/85' : i === current ? 'text-white' : 'text-white/50'}>{t}</span>
              </li>
            ))}
          </ol>
        </div>
        <div
          className="rounded-2xl bg-gradient-to-br from-teal-400/[0.16] to-violet-500/[0.12] px-3.5 py-2.5 ring-1 ring-teal-300/30"
          style={show(s >= LAB.done)}
        >
          <p className="font-heading text-[14px] font-extrabold text-white">🎉 Lab complete!</p>
        </div>
      </div>
      <Board
        s={s}
        items={PETS}
        moves={labMoves}
        labels={['Cat', 'Dog']}
        tints={['bg-pink-400/15', 'bg-amber-300/15']}
        blockAt={LAB.block.end}
        labelClicks={LAB.labelClicks}
        typeStart={LAB.typeStart}
        name={LAB.name}
        saveClick={LAB.saveClick}
        checking={LAB.check as [number, number]}
      />
    </>
  )
}

function ChallengeScene({ s }: { s: number }) {
  return (
    <>
      <div className="absolute inset-y-0 left-0 border-r border-white/[0.07] bg-[#1d1a4a]/80 p-5" style={{ width: PANEL }}>
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200/90">Challenge Lab 2</div>
        <div className="mt-1 font-heading text-[19px] font-extrabold leading-tight text-white">🏆 Build a Cars and Bikes Dataset</div>
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-white/65">
          Help a traffic AI tell cars from bikes.
        </p>
        <span className="mt-3 inline-flex rounded-full bg-amber-300/15 px-3 py-1 text-[11px] font-bold text-amber-100 ring-1 ring-amber-200/25">
          No steps given
        </span>
        <div className="mt-4 rounded-xl bg-amber-300/[0.12] px-3 py-2.5 text-[13px] font-bold text-amber-100 ring-1 ring-amber-200/25" style={show(s >= CH.done)}>
          🏆 Challenge complete!
        </div>
      </div>
      <Board
        s={s}
        items={VEHICLES}
        moves={chMoves}
        labels={['Car', 'Bike']}
        tints={['bg-sky-400/15', 'bg-violet-400/15']}
        blockAt={CH.block.end}
        labelClicks={CH.labelClicks}
        typeStart={CH.typeStart}
        name={CH.name}
        saveClick={CH.saveClick}
        slipItem={3}
      />
      {/* the child thinking before they start */}
      <div
        className="absolute rounded-2xl border-2 border-dashed border-white/15 bg-[#1b1846]/80 px-6 py-4 text-center"
        style={{ left: PANEL + 250, top: 250, ...show(s < CH.think[1]) }}
      >
        <div className="text-[26px]">🤔</div>
      </div>
    </>
  )
}

/* ───────────────────────── the demo ───────────────────────── */

export default function MethodDemo() {
  const reduce = !!useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '-15% 0px' })
  const [t, setT] = useState(0)
  const [still, setStill] = useState(2) // reduced motion: which finished scene to show

  useEffect(() => {
    if (reduce || !inView) return
    const id = setInterval(() => setT((v) => (v + TICK) % CYCLE), TICK)
    return () => clearInterval(id)
  }, [reduce, inView])

  const idx = reduce ? still : t < STARTS[1] ? 0 : t < STARTS[2] ? 1 : 2
  const s = reduce ? DUR[idx] - FADE - 50 : t - STARTS[idx]
  const fading = !reduce && s > DUR[idx] - FADE

  // the cursor (child's hand), what it's carrying, and whether it's pressing
  const cursor = cursorAt(KFS[idx], s)
  const moves = idx === 1 ? labMoves : idx === 2 ? chMoves : []
  const carrying = moves.find((m) => s >= m.start && s < m.end)
  const items = idx === 1 ? PETS : VEHICLES
  const blockDrag = idx === 1 ? LAB.block : idx === 2 ? CH.block : null
  const draggingBlock = blockDrag && s >= blockDrag.start && s < blockDrag.end
  const pressed = !!carrying || !!draggingBlock || CLICKS[idx].some((c) => s >= c - 120 && s < c + 140)

  const pick = (i: number) => (reduce ? setStill(i) : setT(STARTS[i]))

  return (
    <div ref={ref} className="lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:items-center lg:gap-6">
      {/* the three steps: a row on small screens, a column on the left on laptops */}
      <div role="tablist" aria-label="Learn, build, challenge" aria-orientation="vertical" className="mx-auto mb-4 grid max-w-[1040px] grid-cols-3 gap-1.5 sm:mb-5 sm:gap-2 lg:mb-0 lg:max-w-none lg:grid-cols-1 lg:gap-3">
        {STEPS.map((st, i) => {
          const on = i === idx
          return (
            <button
              key={st.title}
              role="tab"
              aria-selected={on}
              onClick={() => pick(i)}
              className={`relative overflow-hidden rounded-2xl px-2 py-3 text-center sm:px-5 sm:py-3.5 sm:text-left lg:py-5 outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-teal-300/70 ${
                on ? 'bg-white/[0.08] ring-1 ring-white/[0.12]' : 'hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-baseline justify-center gap-2 sm:justify-start">
                <span className="hidden text-[13px] font-bold tabular-nums text-white/35 sm:inline">{st.n}</span>
                <span className={`font-heading text-[16px] font-extrabold sm:text-[20px] tracking-[-0.01em] ${on ? 'text-white' : 'text-white/45'}`}>{st.title}</span>
              </div>
              <p className={`mt-0.5 hidden text-[14px] sm:block ${on ? (i === 2 ? 'text-amber-100' : 'text-teal-100') : 'text-white/35'}`}>{st.help}</p>
              {on && !reduce && (
                <span className="absolute inset-x-3 bottom-0 h-[2px] sm:inset-x-5 overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full origin-left bg-gradient-to-r from-violet-400 to-teal-300" style={{ transform: `scaleX(${Math.min(1, s / DUR[idx])})` }} />
                </span>
              )}
            </button>
          )
        })}
      </div>

      <ProductWindow title="ABITA · Your AI Learning Playground">
        <ScaledStage width={W} height={H} minScale={0} dotted={false}>
          <motion.div
            key={idx}
            className="absolute inset-0"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: fading ? 0 : 1 }}
            transition={{ duration: 0.3 }}
          >
            {idx === 0 && <ReaderScene s={s} />}
            {idx === 1 && <GuideScene s={s} />}
            {idx === 2 && <ChallengeScene s={s} />}
          </motion.div>
          {!reduce && carrying && <DragGhost at={cursor} icon={items[carrying.item].emoji} />}
          {!reduce && draggingBlock && <DragGhost at={cursor} icon="🏷️" label="Labelled" />}
          {!reduce && idx > 0 && <Cursor at={cursor} pressed={pressed} />}
        </ScaledStage>
      </ProductWindow>
    </div>
  )
}
