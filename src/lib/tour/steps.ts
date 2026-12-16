import { useRuleStore } from '@/store/useRuleStore'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useUIStore } from '@/store/useUIStore'
import { useCurriculumStore } from '@/store/useCurriculumStore'
import { useTourStore } from '@/store/useTourStore'
import { CURRICULUM } from '@/data/curriculum'
import { requestContents, lastPickedChapter, clearPickedChapter } from '@/lib/curriculum/contents'

export type Gesture = 'tap' | 'drag' | 'dblclick' | 'pinch' | 'pan' | 'none'

export interface TourEnv {
  isTouch: boolean
  find: (selector: string) => Element | null
}

/** What the overlay should show right now for a step. Re-evaluated every tick,
 *  so it can change as the kid opens menus, adds blocks, etc. */
export interface StepView {
  /** CSS selector to spotlight; null = centred bubble with no spotlight. */
  target: string | null
  text: string
  gesture: Gesture
  /** For drag gestures: where the ghost hand drags to. */
  dragTo?: string
  /** Other things the bubble must not cover (e.g. the blocks being wired). */
  avoid?: (string | null)[]
  /** 'side' = put the bubble left/right of the target first (menus, sidebars). */
  prefer?: 'side'
  /** A glowing "parking spot" (screen px, centre + size) to drop a block into. */
  zone?: { x: number; y: number; w: number; h: number }
  /** For drag gestures towards a spot that isn't an element (e.g. the zone). */
  dragToPoint?: { x: number; y: number }
  /** Explain-only card: the bubble shows "Got it →" and nothing has to be done. */
  info?: boolean
}

export interface TourStep {
  id: string
  emoji: string
  title: string
  onEnter?: () => void
  /** Checked when the step starts; true = already satisfied, move straight on. */
  skipIf?: () => boolean
  capture?: () => unknown
  /** Checked every tick: true = the snapshot is stale (e.g. drop spot went off screen), take a new one. */
  recaptureIf?: (baseline: unknown) => boolean
  view: (env: TourEnv, baseline: unknown) => StepView
  isDone: (baseline: unknown) => boolean
  /** Runs when the kid presses "Skip step" — e.g. place the block for them so later steps still work. */
  onSkip?: () => void
}

// ── helpers ──────────────────────────────────────────────────────────────────

const refs = () => useTourStore.getState().refs
/** Rename step: wait until they stop typing before moving on. */
const renameWatch = { name: '', at: 0 }

function tourSwitch() {
  const list = useRuleStore.getState().switchBlocks
  return list.find((b) => b.id === refs().switchId) ?? list[list.length - 1]
}

function tourBulb() {
  const list = useWorkflowStore.getState().bulbBlocks
  return list.find((b) => b.id === refs().bulbId) ?? list[list.length - 1]
}

const nodeSel = (id: string | undefined) => (id ? `.react-flow__node[data-id="${id}"]` : null)
const handleSel = (nodeId: string | undefined, handleId: string) =>
  nodeId ? `.react-flow__handle[data-nodeid="${nodeId}"][data-handleid="${handleId}"]` : null

export function readViewport(): { x: number; y: number; zoom: number } | null {
  const el = document.querySelector('.react-flow__viewport') as HTMLElement | null
  if (!el) return null
  const t = getComputedStyle(el).transform
  if (!t || t === 'none') return { x: 0, y: 0, zoom: 1 }
  const m = new DOMMatrixReadOnly(t)
  return { x: m.e, y: m.f, zoom: m.a }
}

/** "Line them up" drop spot: where the Bulb should sit, right in front of the Switch. */
const ZONE_W = 190
const ZONE_H = 170
/** Gap from the Switch's centre to the spot's centre, in canvas units. */
const LINE_UP_GAP = 270

/** Screen centre of the drop spot (stored as an offset from the Switch). */
function zoneCentre(baseline: unknown) {
  const d = baseline as { dx: number; dy: number } | null
  const sel = nodeSel(tourSwitch()?.id)
  const el = sel ? document.querySelector(sel) : null
  if (!d || !el) return null
  const r = el.getBoundingClientRect()
  const zoom = readViewport()?.zoom ?? 1
  return { x: r.left + r.width / 2 + d.dx * zoom, y: r.top + r.height / 2 + d.dy * zoom, zoom }
}

/** "Open the menu, then drag the item" — one step whose view follows the menu state. */
function addBlockStep(opts: {
  id: string
  emoji: string
  title: string
  menuSel: string
  menuLabel: string
  itemSel: string
  itemLabel: string
  ids: () => string[]
  refKey: 'switchId' | 'bulbId'
  /** Block placed for the kid if they skip this step (later steps need it). */
  blockType: 'switch' | 'bulb'
  onEnter?: () => void
}): TourStep {
  return {
    id: opts.id,
    onSkip: () => {
      if (opts.ids().length === 0) useUIStore.getState().requestQuickAdd(opts.blockType)
    },
    emoji: opts.emoji,
    title: opts.title,
    onEnter: opts.onEnter,
    capture: () => opts.ids(),
    view: ({ isTouch, find }) => {
      if (find(opts.itemSel)) {
        return {
          target: opts.itemSel,
          gesture: 'drag',
          dragTo: '[data-tour="canvas"]',
          prefer: 'side',
          text: isTouch
            ? `Press and hold **${opts.itemLabel}**, then drag it onto the canvas. (Tapping it works too!)`
            : `Drag **${opts.itemLabel}** onto the canvas. (Clicking it works too!)`,
        }
      }
      return {
        target: opts.menuSel,
        gesture: 'tap',
        text: `${isTouch ? 'Tap' : 'Click'} **${opts.menuLabel}** to open the block menu.`,
      }
    },
    isDone: (baseline) => {
      const before = new Set((baseline as string[] | undefined) ?? [])
      const added = opts.ids().find((id) => !before.has(id))
      if (added) useTourStore.getState().setRef(opts.refKey, added)
      return !!added
    },
  }
}

// ── lessons panel helpers ────────────────────────────────────────────────────

function lessonsOpen() {
  return !!document.querySelector('[data-tour="curriculum-next"]')
}

function lessonsClosedView(isTouch: boolean): StepView {
  return {
    target: '[data-tour="curriculum-open"]',
    gesture: 'tap',
    text: `${isTouch ? 'Tap' : 'Click'} the **🧠 brain** on the left to open the **Curriculum**.`,
  }
}

/** Lesson steps point at the 🧠 button first if the panel is folded away. */
function whenLessonsOpen(isTouch: boolean, v: StepView): StepView {
  // Keep the bubble beside the lessons panel so it never hides what we're pointing at.
  return lessonsOpen() ? { ...v, avoid: [...(v.avoid ?? []), '[data-tour="lesson-panel"]'] } : lessonsClosedView(isTouch)
}

// ── lessons: the tour walks through the first chapter, the start of the book ──

const FIRST_CHAPTER = CURRICULUM[0]
const listOpen = (name: 'chapter-list' | 'card-list') => !!document.querySelector(`[data-tour="${name}"]`)
/** Each step only counts once the kid has actually seen / used the thing (so they learn where it is). */
const seen = { chapters: false, hand: false }

// ── the Getting Started tour ─────────────────────────────────────────────────────────────
// Two objectives, every step serves one:
//  A. Build and run: add, line up, wire, run, change a property, move with the ✋ Hand tool, zoom (steps 1–9).
//  B. Find my way in the Curriculum: chapters → open one → Next / Prev (steps 10–13).

export const TOUR_STEPS: TourStep[] = [
  addBlockStep({
    id: 'add-switch',
    emoji: '🎚️',
    title: 'Add your first block',
    menuSel: '[data-tour="menu-rule"]',
    menuLabel: '🔌 Rule-Based',
    itemSel: '[data-tour="palette-switch"]',
    itemLabel: 'the 🎚️ Switch',
    ids: () => useRuleStore.getState().switchBlocks.map((b) => b.id),
    refKey: 'switchId',
    blockType: 'switch',
    // Start from a clean view: close Properties so the toolbar shows full labels.
    onEnter: () => {
      const ui = useUIStore.getState()
      ui.clearSelectedBlock()
      ui.setCanvasTool('select')
    },
  }),

  addBlockStep({
    id: 'add-bulb',
    emoji: '💡',
    title: 'Add a light bulb',
    menuSel: '[data-tour="menu-actions"]',
    menuLabel: '⚡ Actions',
    itemSel: '[data-tour="palette-bulb"]',
    itemLabel: 'the 💡 Bulb',
    ids: () => useWorkflowStore.getState().bulbBlocks.map((b) => b.id),
    refKey: 'bulbId',
    blockType: 'bulb',
  }),

  {
    id: 'line-up',
    emoji: '📐',
    title: 'Line them up',
    onEnter: () => useUIStore.getState().setCanvasTool('select'),
    // Pick the spot in front of the Switch (same row, to its right, with a gap), kept on screen.
    capture: () => {
      const swSel = nodeSel(tourSwitch()?.id)
      const sw = swSel ? document.querySelector(swSel) : null
      const canvas = document.querySelector('[data-tour="canvas"]')
      if (!sw || !canvas) return null
      const r = sw.getBoundingClientRect()
      const cr = canvas.getBoundingClientRect()
      const c = {
        left: Math.max(cr.left, 0),
        top: Math.max(cr.top, 0),
        right: Math.min(cr.right, window.innerWidth),
        bottom: Math.min(cr.bottom, window.innerHeight),
      }
      const z = readViewport()?.zoom ?? 1
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      const ideal = { x: cx + LINE_UP_GAP * z, y: cy }
      const bSel = nodeSel(tourBulb()?.id)
      const br = bSel ? document.querySelector(bSel)?.getBoundingClientRect() : undefined
      const hw = (ZONE_W / 2) * z
      const hh = (ZONE_H / 2) * z

      // Things the spot must not sit on: the switch, the bulb (so there is always a drag to do),
      // the zoom buttons, the toolbar.
      const blockers = [
        r,
        br,
        document.querySelector('.react-flow__controls')?.getBoundingClientRect(),
        document.querySelector('[data-tour="menu-rule"]')?.closest('.glass-panel')?.getBoundingClientRect(),
      ].filter((b): b is DOMRect => !!b)
      const hits = (p: { x: number; y: number }) =>
        blockers.some((b) => p.x + hw > b.left - 16 && p.x - hw < b.right + 16 && p.y + hh > b.top - 16 && p.y - hh < b.bottom + 16)

      // As close to "right in front of the Switch" as the screen allows.
      let best: { x: number; y: number } | null = null
      let bestScore = Infinity
      for (let x = c.left + hw + 16; x <= c.right - hw - 16; x += 16) {
        for (let y = c.top + hh + 16; y <= c.bottom - hh - 16; y += 16) {
          const p = { x, y }
          if (hits(p)) continue
          const score = Math.abs(x - ideal.x) + Math.abs(y - ideal.y) * 3 + (x < cx + 140 * z ? 600 : 0)
          if (score < bestScore) { bestScore = score; best = p }
        }
      }
      const spot = best ?? ideal
      // Remember it relative to the Switch (in canvas units), so it survives the canvas auto-fitting or moving.
      return { dx: (spot.x - cx) / z, dy: (spot.y - cy) / z }
    },
    recaptureIf: (baseline) => {
      const s = zoneCentre(baseline)
      const canvas = document.querySelector('[data-tour="canvas"]')
      const bSel = nodeSel(tourBulb()?.id)
      if (bSel && document.querySelector(bSel)?.classList.contains('dragging')) return false
      if (!s || !canvas) return false
      const c = canvas.getBoundingClientRect()
      const hw = (ZONE_W / 2) * s.zoom
      const hh = (ZONE_H / 2) * s.zoom
      return (
        s.x - hw < Math.max(c.left, 0) || s.x + hw > Math.min(c.right, window.innerWidth) ||
        s.y - hh < Math.max(c.top, 0) || s.y + hh > Math.min(c.bottom, window.innerHeight)
      )
    },
    view: ({ isTouch }, baseline) => {
      const s = zoneCentre(baseline)
      const zone = s ? { x: s.x, y: s.y, w: ZONE_W * s.zoom, h: ZONE_H * s.zoom } : undefined
      return {
        target: nodeSel(tourBulb()?.id),
        gesture: 'drag',
        dragToPoint: s ? { x: s.x, y: s.y } : undefined,
        zone,
        avoid: [nodeSel(tourSwitch()?.id)],
        text: `Tidy canvases are easier to build on!\n\n**${isTouch ? 'Press, hold and drag' : 'Click, hold and drag'}** the **Bulb** into the glowing spot, **in front of the Switch**.`,
      }
    },
    isDone: (baseline) => {
      const s = zoneCentre(baseline)
      const sel = nodeSel(tourBulb()?.id)
      const el = sel ? document.querySelector(sel) : null
      if (!s || !el || el.classList.contains('dragging')) return false
      const r = el.getBoundingClientRect()
      return Math.hypot(r.left + r.width / 2 - s.x, r.top + r.height / 2 - s.y) < 55 * s.zoom
    },
  },

  {
    id: 'connect',
    emoji: '🔗',
    title: 'Connect the blocks',
    onEnter: () => useUIStore.getState().setCanvasTool('select'),
    view: ({ isTouch }) => {
      const from = handleSel(tourSwitch()?.id, 'rule-out')
      const to = handleSel(tourBulb()?.id, 'bulb-in')
      return {
        target: from,
        gesture: 'drag',
        dragTo: to ?? undefined,
        avoid: [nodeSel(tourSwitch()?.id), nodeSel(tourBulb()?.id)],
        text: `Blocks talk through their dots. ${isTouch ? 'Put your finger on' : 'Grab'} the **green dot** on the Switch and drag a wire to the dot on the Bulb.`,
      }
    },
    isDone: () => {
      const b = tourBulb()
      return !!b?.linkedRuleBlockId
    },
  },

  {
    id: 'toggle',
    emoji: '✨',
    title: 'Turn it on!',
    view: ({ isTouch }) => {
      const n = nodeSel(tourSwitch()?.id)
      return {
        target: n ? `${n} [data-tour="switch-toggle"]` : null,
        gesture: 'tap',
        avoid: [n, nodeSel(tourBulb()?.id)],
        text: `${isTouch ? 'Tap' : 'Click'} the **switch** to flip it ON. Watch what happens to the bulb!`,
      }
    },
    isDone: () => !!tourBulb()?.isOn,
  },

  {
    id: 'open-props',
    emoji: '⚙️',
    title: 'Open the Properties',
    onEnter: () => useUIStore.getState().setCanvasTool('select'),
    view: ({ isTouch }) => ({
      target: nodeSel(tourBulb()?.id),
      gesture: 'dblclick',
      avoid: [nodeSel(tourSwitch()?.id)],
      text: `It worked! 🎉 Every block has settings you can change.\n\n${isTouch ? 'Double-tap' : 'Double-click'} the **Bulb** to open its **Properties**.`,
    }),
    isDone: () => {
      const ui = useUIStore.getState()
      return !!ui.selectedBlockId && ui.selectedBlockId === tourBulb()?.id
    },
  },

  {
    id: 'rename',
    emoji: '✏️',
    title: 'Change a property',
    capture: () => tourBulb()?.name ?? '',
    view: ({ isTouch, find }) => {
      if (find('[data-tour="bulb-name-input"]')) {
        return {
          target: '[data-tour="bulb-name-input"]',
          gesture: 'tap',
          prefer: 'side',
          text: 'This is the **Properties** panel: it changes how a block works.\n\nGive your bulb a new name: try **My Lamp**!',
        }
      }
      return {
        target: nodeSel(tourBulb()?.id),
        gesture: 'dblclick',
        text: `The Properties panel closed. ${isTouch ? 'Double-tap' : 'Double-click'} the **Bulb** again to open it.`,
      }
    },
    isDone: (baseline) => {
      const name = tourBulb()?.name
      if (name === undefined || name.trim() === '' || name === baseline) return false
      // Don't jump away mid-word: wait until they've stopped typing for a moment.
      const now = Date.now()
      if (name !== renameWatch.name) { renameWatch.name = name; renameWatch.at = now; return false }
      return now - renameWatch.at > 1200
    },
  },

  {
    id: 'look-around',
    emoji: '✋',
    title: 'Move around',
    // Close Properties so the whole canvas is free to slide.
    onEnter: () => {
      seen.hand = false
      useUIStore.getState().clearSelectedBlock()
    },
    capture: () => readViewport(),
    view: ({ isTouch }) => {
      const tap = isTouch ? 'Tap' : 'Click'
      if (useUIStore.getState().canvasTool !== 'pan') {
        return {
          target: '[data-tour="tool-hand"]',
          gesture: 'tap',
          text: seen.hand
            ? `Pick the **✋ Hand tool** again to slide the canvas.`
            : `Your canvas will grow as you build. ${tap} the **✋ Hand tool** to move around it.`,
        }
      }
      seen.hand = true
      return {
        target: '[data-tour="canvas"]',
        gesture: 'pan',
        avoid: ['.react-flow__controls'],
        text: `Now **${isTouch ? 'press, hold and drag' : 'click, hold and drag'}** anywhere, even over your blocks, to slide the canvas.`,
      }
    },
    // They picked the Hand tool, then slid the canvas.
    isDone: (baseline) => {
      const v0 = baseline as { x: number; y: number; zoom: number } | null
      const v = readViewport()
      if (!seen.hand || !v0 || !v) return false
      return Math.abs(v.x - v0.x) + Math.abs(v.y - v0.y) > 80
    },
  },

  {
    id: 'zoom',
    emoji: '🔍',
    title: 'Zoom in and out',
    // Done sliding: back to the normal Select tool (zooming works with any tool).
    onEnter: () => useUIStore.getState().setCanvasTool('select'),
    capture: () => readViewport(),
    view: ({ isTouch }) =>
      isTouch
        ? {
            target: '[data-tour="canvas"]',
            gesture: 'pinch',
            text: '**Pinch** with two fingers to zoom in and out.\n\nThe **⛶** button in the corner fits everything on screen.',
          }
        : {
            target: '.react-flow__controls',
            gesture: 'tap',
            prefer: 'side',
            text: 'Press **➕** to zoom in and **➖** to zoom out.\n\n**⛶** fits everything on screen.',
          },
    isDone: (baseline) => {
      const v0 = baseline as { x: number; y: number; zoom: number } | null
      const v = readViewport()
      if (!v0 || !v) return false
      const z = v.zoom / (v0.zoom || 1)
      return z > 1.12 || z < 0.89
    },
  },

  {
    id: 'open-lessons',
    emoji: '🧠',
    title: 'The Curriculum',
    onEnter: () => {
      // Done moving around: back to the normal Select tool, ready to build.
      useUIStore.getState().setCanvasTool('select')
      // Remember the lessons as they are, so the tour's clicking around is undone at the end.
      // Brand-new learners are put on the very first card afterwards, wherever the lessons happened to be open.
      const cur = useCurriculumStore.getState()
      const isNew = cur.completedStepIds.length === 0 && !!CURRICULUM[0]
      useTourStore.getState().saveLessons({
        moduleId: isNew ? CURRICULUM[0].id : cur.currentModuleId,
        stepIndex: isNew ? 0 : cur.currentStepIndex,
        completed: cur.completedStepIds,
      })
      // Opening the Curriculum lands on the list of chapters, like a book's contents page.
      requestContents()
    },
    skipIf: lessonsOpen,
    view: ({ isTouch }) => lessonsClosedView(isTouch),
    isDone: lessonsOpen,
  },

  {
    id: 'pick-chapter',
    emoji: '📚',
    title: 'The chapters',
    onEnter: () => {
      seen.chapters = false
      clearPickedChapter()
    },
    view: ({ isTouch }) => {
      const tap = isTouch ? 'Tap' : 'Click'
      if (listOpen('chapter-list')) {
        seen.chapters = true
        return whenLessonsOpen(isTouch, {
          target: FIRST_CHAPTER ? `[data-tour="chapter-${FIRST_CHAPTER.id}"]` : '[data-tour="chapter-list"]',
          gesture: 'tap',
          prefer: 'side',
          text: `Here's your book: it starts with **Start Here**, then the chapters in order. ✓ marks the ones you finished.\n\n${tap} **${FIRST_CHAPTER?.title ?? 'the first chapter'}** to open it.`,
        })
      }
      return whenLessonsOpen(isTouch, {
        target: '[data-tour="chapter-picker"]',
        gesture: 'tap',
        prefer: 'side',
        text: `${tap} **All ▾** to see all the chapters.`,
      })
    },
    isDone: () => seen.chapters && lastPickedChapter() === FIRST_CHAPTER?.id && !listOpen('chapter-list'),
  },

  {
    id: 'next-card',
    emoji: '➡️',
    title: 'Next card',
    // Start the chapter at its first card, so Next and Prev work the same for everyone.
    onEnter: () => useCurriculumStore.getState().goToStep(0),
    capture: () => {
      const c = useCurriculumStore.getState()
      return { m: c.currentModuleId, i: c.currentStepIndex }
    },
    view: ({ isTouch }) =>
      whenLessonsOpen(isTouch, {
        target: '[data-tour="curriculum-next"]',
        gesture: 'tap',
        prefer: 'side',
        text: `${isTouch ? 'Tap' : 'Press'} **Next →** to go to the next card.`,
      }),
    isDone: (baseline) => {
      const b = baseline as { m: string; i: number } | undefined
      const c = useCurriculumStore.getState()
      return !!b && (c.currentModuleId !== b.m || c.currentStepIndex !== b.i)
    },
  },

  {
    id: 'prev-card',
    emoji: '⬅️',
    title: 'Go back',
    capture: () => useCurriculumStore.getState().currentStepIndex,
    view: ({ isTouch }) =>
      whenLessonsOpen(isTouch, {
        target: '[data-tour="curriculum-prev"]',
        gesture: 'tap',
        prefer: 'side',
        text: `Want to read a card again? ${isTouch ? 'Tap' : 'Press'} **← Prev** to go back one card.`,
      }),
    isDone: (baseline) => useCurriculumStore.getState().currentStepIndex < (baseline as number),
  },
]
