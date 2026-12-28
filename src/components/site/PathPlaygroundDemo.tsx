'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { CanvasNode, ProductWindow, ScaledStage, Wire } from './productParts'
import { CURRICULUM } from './CurriculumSection'
import { Cursor, DragGhost, Kf, XY, cursorAt } from './demoCursor'

/*
 * The learning path drives the playground. Left: the chapters. Right: a canvas where a cursor drags blocks
 * from the block menu and builds that chapter's project. Three chapters play in turn:
 *   Ch 2 Rule-Based Systems → Switch + IF + Bulb, flip the switch, the bulb lights
 *   Ch 4 Understanding Data → pictures sorted into Cat and Dog
 *   Ch 6 AI Models & Predictions → dataset + image model + result: it trains, then guesses "Cat 96%"
 * Plays only while on screen; with reduced motion it shows Chapter 6 finished, with no cursor.
 */

const W = 1040
const H = 470
const PANEL = 300 // chapter sidebar
const CW = W - PANEL // canvas width
const SCENE = 5800 // ms per chapter
const TICK = 50

/* The block menu along the top of the canvas (same in every scene, like the real app) */
const MENU = [
  { icon: '🎚️', label: 'Switch' },
  { icon: '🔀', label: 'IF' },
  { icon: '💡', label: 'Bulb' },
  { icon: '🏷️', label: 'Labelled' },
  { icon: '🤖', label: 'Image Model' },
  { icon: '🎯', label: 'Result' },
]
const CHIP_W = 108
const menuAt = (i: number): XY => [24 + i * (CHIP_W + 9) + CHIP_W / 2, 38]

type Drag = { from: XY; to: XY; start: number; end: number; ghost: { icon: string; label: string } }
type Scene = { chapter: number; caption: string; drags: Drag[]; extra?: Kf[] }

const REST: XY = [CW - 70, H - 60]
const menuDrag = (i: number, to: XY, start: number, end: number): Drag => ({ from: menuAt(i), to, start, end, ghost: MENU[i] })

/* Scene 2 (data): the Data Bank row and where each picture lands */
const PICS = [
  { emoji: '🐱', label: 0 },
  { emoji: '🐶', label: 1 },
  { emoji: '🐱', label: 0 },
  { emoji: '🐶', label: 1 },
  { emoji: '🐱', label: 0 },
  { emoji: '🐶', label: 1 },
] as const
const bankAt = (i: number): XY => [96 + i * 56, 132]
const slotAt = (label: number, k: number): XY => [(label === 0 ? 104 : 404) + k * 54, 306]
const picDrags: Drag[] = PICS.map((p, i) => {
  const k = PICS.slice(0, i).filter((q) => q.label === p.label).length
  const start = 1300 + i * 520
  return { from: bankAt(i), to: slotAt(p.label, k), start, end: start + 380, ghost: { icon: p.emoji, label: '' } }
})

const SCENES: Scene[] = [
  {
    chapter: 1,
    caption: 'Chapter 2 · Build it with rules',
    drags: [menuDrag(0, [135, 246], 300, 1000), menuDrag(1, [355, 246], 1150, 1850), menuDrag(2, [565, 246], 2000, 2700)],
    extra: [
      { t: 3200, at: [176, 268] },
      { t: 3700, at: [176, 268] },
    ],
  },
  {
    chapter: 3,
    caption: 'Chapter 4 · Prepare the data',
    drags: [menuDrag(3, [370, 262], 300, 1000), ...picDrags],
  },
  {
    chapter: 5,
    caption: 'Chapter 6 · Train a model and predict',
    drags: [menuDrag(3, [125, 252], 300, 1000), menuDrag(4, [370, 252], 1150, 1850), menuDrag(5, [610, 252], 2000, 2700)],
  },
]
const CYCLE = SCENE * SCENES.length

function keyframes(sc: Scene): Kf[] {
  const k: Kf[] = [{ t: 0, at: REST }]
  for (const d of sc.drags) k.push({ t: d.start, at: d.from }, { t: d.end, at: d.to })
  if (sc.extra) k.push(...sc.extra)
  k.push({ t: SCENE - 600, at: REST }, { t: SCENE, at: REST })
  return k.sort((a, b) => a.t - b.t)
}
/* ── small pieces ── */

function Tile({ emoji, tint = 'bg-white/[0.07]', size = 44 }: { emoji: string; tint?: string; size?: number }) {
  return (
    <div className={`flex items-center justify-center rounded-lg ${tint}`} style={{ width: size, height: size, fontSize: size * 0.5 }}>
      {emoji}
    </div>
  )
}

function Appear({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <div className="transition-[opacity,transform] duration-300" style={{ opacity: show ? 1 : 0, transform: show ? 'none' : 'scale(0.94)' }}>
      {children}
    </div>
  )
}

/* ── scenes ── */

function RulesScene({ s, reduce }: { s: number; reduce: boolean }) {
  const d = SCENES[0].drags
  const placed = (k: number) => s >= d[k].end
  const wired = s >= 2850
  const on = s >= 3350
  const Y = 246
  return (
    <>
      <svg className="absolute inset-0" width={CW} height={H} aria-hidden>
        {wired && (
          <>
            <Wire d={`M 210 ${Y} L 280 ${Y}`} reduce={reduce} lit={on} />
            <Wire d={`M 430 ${Y} L 500 ${Y}`} delay={0.5} reduce={reduce} lit={on} />
          </>
        )}
      </svg>
      <Appear show={placed(0)}>
        <CanvasNode x={60} y={Y - 50} w={150} title="Switch" icon="🎚️">
          <div className="flex items-center justify-between">
            <span className={`text-[13px] font-bold ${on ? 'text-teal-200' : 'text-white/50'}`}>{on ? 'ON' : 'OFF'}</span>
            <span className={`relative h-6 w-11 rounded-full transition-colors duration-300 ${on ? 'bg-teal-400' : 'bg-white/15'}`}>
              <span className="absolute top-1 h-4 w-4 rounded-full bg-white transition-[left] duration-300" style={{ left: on ? 24 : 4 }} />
            </span>
          </div>
        </CanvasNode>
      </Appear>
      <Appear show={placed(1)}>
        <CanvasNode x={280} y={Y - 50} w={150} title="IF" icon="🔀">
          <div className="rounded-lg bg-violet-400/15 px-2.5 py-1.5 text-[12px] font-semibold text-violet-100 ring-1 ring-violet-300/20">IF Switch is ON</div>
        </CanvasNode>
      </Appear>
      <Appear show={placed(2)}>
        <CanvasNode x={500} y={Y - 62} w={130} title="Bulb" icon="💡" glow={on}>
          <div className="flex flex-col items-center">
            <span
              className="text-[34px] leading-none transition-[filter,opacity] duration-500"
              style={{ filter: on ? 'drop-shadow(0 0 16px rgba(252,211,77,0.9))' : 'grayscale(1)', opacity: on ? 1 : 0.45 }}
            >
              💡
            </span>
            <span className={`mt-1 text-[12px] font-bold ${on ? 'text-amber-200' : 'text-white/45'}`}>{on ? 'On' : 'Off'}</span>
          </div>
        </CanvasNode>
      </Appear>
    </>
  )
}

function DataScene({ s }: { s: number }) {
  const d = SCENES[1].drags
  const blockIn = s >= d[0].end
  const landed = (i: number) => s >= picDrags[i].end
  const lifted = (i: number) => s >= picDrags[i].start
  return (
    <>
      <div className="absolute left-[60px] top-[84px]">
        <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">🗂️ Data Bank</div>
        <div className="flex gap-3 rounded-2xl bg-white/[0.04] p-2.5 ring-1 ring-white/[0.08]">
          {PICS.map((p, i) => (
            <div key={i} className="transition-opacity duration-200" style={{ opacity: lifted(i) ? 0.15 : 1 }}>
              <Tile emoji={p.emoji} />
            </div>
          ))}
        </div>
      </div>
      <Appear show={blockIn}>
        <CanvasNode x={60} y={200} w={620} title="Labelled" icon="🏷️">
          <div className="grid grid-cols-2 gap-3">
            {['Cat', 'Dog'].map((lab, li) => (
              <div key={lab} className="h-[92px] rounded-xl bg-white/[0.03] p-2.5 ring-1 ring-white/[0.06]">
                <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-white/85">
                  <span className={`h-2 w-2 rounded-full ${li === 0 ? 'bg-pink-400' : 'bg-amber-300'}`} />
                  {lab}
                </div>
              </div>
            ))}
          </div>
        </CanvasNode>
      </Appear>
      {/* landed pictures, positioned in canvas coordinates */}
      {PICS.map((p, i) => {
        const k = PICS.slice(0, i).filter((q) => q.label === p.label).length
        const [x, y] = slotAt(p.label, k)
        return landed(i) ? (
          <div key={i} className="absolute" style={{ left: x - 22, top: y - 22 }}>
            <Tile emoji={p.emoji} tint={p.label === 0 ? 'bg-pink-400/15' : 'bg-amber-300/15'} />
          </div>
        ) : null
      })}
    </>
  )
}

function ModelScene({ s, reduce }: { s: number; reduce: boolean }) {
  const d = SCENES[2].drags
  const placed = (k: number) => s >= d[k].end
  const wired = s >= 2850
  const learn = Math.max(0, Math.min(1, (s - 3000) / 1200))
  const guess = s >= 4400
  const Y = 252
  return (
    <>
      <svg className="absolute inset-0" width={CW} height={H} aria-hidden>
        {wired && (
          <>
            <Wire d={`M 210 ${Y} L 270 ${Y}`} reduce={reduce} lit={learn > 0 && learn < 1} />
            <Wire d={`M 470 ${Y} L 530 ${Y}`} delay={0.4} reduce={reduce} lit={learn >= 1 && !guess} />
          </>
        )}
      </svg>
      <Appear show={placed(0)}>
        <CanvasNode x={40} y={Y - 62} w={170} title="Pets" icon="🏷️">
          <div className="space-y-1.5">
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <Tile key={i} emoji="🐱" tint="bg-pink-400/15" size={32} />
              ))}
            </div>
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <Tile key={i} emoji="🐶" tint="bg-amber-300/15" size={32} />
              ))}
            </div>
          </div>
        </CanvasNode>
      </Appear>
      <Appear show={placed(1)}>
        <CanvasNode x={270} y={Y - 52} w={200} title="Image Model" icon="🤖" active={learn > 0 && learn < 1}>
          <div className="flex items-center justify-between text-[12px] font-semibold text-white/60">
            <span>{learn >= 1 ? 'Learned ✓' : learn > 0 ? 'Learning…' : 'Ready to learn'}</span>
            <span className="tabular-nums text-teal-200">{Math.round(92 * learn)}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-full origin-left rounded-full bg-gradient-to-r from-violet-400 to-teal-300" style={{ transform: `scaleX(${0.92 * learn})` }} />
          </div>
        </CanvasNode>
      </Appear>
      <Appear show={placed(2)}>
        <CanvasNode x={530} y={Y - 56} w={170} title="Result" icon="🎯" active={guess}>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-teal-200/70">It thinks</div>
          <div className="mt-0.5 font-heading text-[24px] font-extrabold leading-tight text-white">
            {guess ? (
              <>
                Cat <span className="text-teal-200">96%</span>
              </>
            ) : (
              <span className="text-white/25">…</span>
            )}
          </div>
        </CanvasNode>
      </Appear>
    </>
  )
}

/* ── the window ── */

export default function PathPlaygroundDemo() {
  const reduce = !!useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '-15% 0px' })
  const [t, setT] = useState(0)
  useEffect(() => {
    if (reduce || !inView) return
    const id = setInterval(() => setT((v) => (v + TICK) % CYCLE), TICK)
    return () => clearInterval(id)
  }, [reduce, inView])

  const idx = reduce ? 2 : Math.floor(t / SCENE)
  const s = reduce ? SCENE - 700 : t % SCENE
  const scene = SCENES[idx]
  const kfs = keyframes(scene)
  const cursor = cursorAt(kfs, s)
  const dragging = scene.drags.find((d) => s >= d.start && s < d.end)
  const pressed = !!dragging || (idx === 0 && s >= 3150 && s < 3400)
  const fadeOut = !reduce && s > SCENE - 350

  return (
    <div ref={ref}>
      <ProductWindow title="ABITA · Your AI Learning Playground">
        <ScaledStage width={W} height={H} minScale={0.4} dotted={false}>
          {/* ── Learning path ── */}
          <div className="absolute inset-y-0 left-0 border-r border-white/[0.07] bg-[#1d1a4a]/80 px-4 py-4" style={{ width: PANEL }}>
            <div className="flex items-baseline justify-between px-2 pb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">
              <span>Learning path</span>
              <span className="normal-case tracking-normal text-white/35">{CURRICULUM.length} chapters</span>
            </div>
            <ol className="space-y-0.5">
              {CURRICULUM.map((c, i) => {
                const here = i === scene.chapter
                const done = i < scene.chapter
                return (
                  <li
                    key={c.title}
                    className={`flex items-center gap-2.5 rounded-xl px-2.5 py-[6px] transition-colors duration-500 ${here ? 'bg-white/[0.08] ring-1 ring-teal-300/30' : ''}`}
                  >
                    <span
                      className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold transition-colors duration-500 ${
                        done ? 'bg-teal-300 text-[#14123a]' : here ? 'bg-white text-[#25226a]' : 'bg-white/10 text-white/45'
                      }`}
                    >
                      {done ? '✓' : i + 1}
                    </span>
                    {/* Only "Chapter N": the names come later on the page, so here they're soft placeholder bars */}
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className={`whitespace-nowrap text-[13px] transition-colors duration-500 ${here ? 'font-bold text-white' : done ? 'text-white/70' : 'text-white/40'}`}>
                        Chapter {i + 1}
                      </span>
                      <span
                        aria-hidden
                        className={`h-[6px] rounded-full transition-colors duration-500 ${here ? 'bg-teal-300/50' : done ? 'bg-white/15' : 'bg-white/[0.07]'}`}
                        style={{ width: [72, 54, 88, 64, 80, 58, 92, 70, 84, 62, 76][i % 11] }}
                      />
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>

          {/* ── Playground ── */}
          <div
            className="absolute inset-y-0 right-0"
            style={{ left: PANEL, backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
          >
            {/* Block menu */}
            <div className="absolute left-[18px] right-[18px] top-[16px] flex gap-[9px] rounded-2xl bg-[#262262]/85 p-1.5 ring-1 ring-white/10">
              {MENU.map((m, i) => {
                const active = dragging && dragging.ghost.label === m.label
                return (
                  <div
                    key={m.label}
                    className={`flex h-[32px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl text-[12px] font-semibold transition-colors duration-200 ${
                      active ? 'bg-violet-500/40 text-white' : 'bg-white/[0.06] text-white/75'
                    }`}
                    style={{ width: CHIP_W }}
                  >
                    <span>{m.icon}</span>
                    {m.label}
                  </div>
                )
              })}
            </div>

            <motion.div
              key={idx}
              className="absolute inset-0"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: fadeOut ? 0 : 1 }}
              transition={{ duration: 0.35 }}
            >
              {idx === 0 && <RulesScene s={s} reduce={reduce} />}
              {idx === 1 && <DataScene s={s} />}
              {idx === 2 && <ModelScene s={s} reduce={reduce} />}
            </motion.div>

            {/* What this chapter is about */}
            <motion.div
              key={`cap-${idx}`}
              className="absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#262262]/90 px-4 py-2 text-[13px] font-bold text-white ring-1 ring-white/15"
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              {scene.caption}
            </motion.div>

            {/* The child's hand: a dragged block follows the cursor */}
            {!reduce && dragging && <DragGhost at={cursor} icon={dragging.ghost.icon} label={dragging.ghost.label} />}
            {!reduce && <Cursor at={cursor} pressed={pressed} />}
          </div>
        </ScaledStage>
      </ProductWindow>
    </div>
  )
}
