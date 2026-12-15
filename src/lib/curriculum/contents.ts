/**
 * The Curriculum opens on its Contents (the chapter list) once per visit, like opening a book.
 * Only the first time the panel appears after a page load. Reopening the panel later keeps
 * the student on their card, so a lab in progress is never interrupted.
 */
let decided = false
const closers = new Set<() => void>()
const openers = new Set<() => void>()
let requested = false
let picked: string | null = null

/** True only the first time it's asked in this visit (and never after skipContents). */
export function claimContents(): boolean {
  if (decided) return false
  decided = true
  return true
}

/** "Start reading now" (e.g. the hand-off after the missions): don't show the Contents, and close it if it's up. */
export function skipContents() {
  decided = true
  closers.forEach((close) => close())
}

/** The panel registers how to close its Contents, for skipContents. */
export function onSkipContents(close: () => void) {
  closers.add(close)
  return () => { closers.delete(close) }
}

/** Show the Contents: now if the panel is open, otherwise as soon as it opens (the tour uses this). */
export function requestContents() {
  if (openers.size > 0) openers.forEach((open) => open())
  else requested = true
}

/** The panel asks this when it opens: was the Contents asked for? (Answers once.) */
export function takeContentsRequest(): boolean {
  const r = requested
  requested = false
  return r
}

/** The panel registers how to open its Contents, for requestContents. */
export function onRequestContents(open: () => void) {
  openers.add(open)
  return () => { openers.delete(open) }
}

/** Which chapter the student last picked from the list (even the one they're already in). */
export function notePickedChapter(id: string) {
  picked = id
}
export function lastPickedChapter() {
  return picked
}
export function clearPickedChapter() {
  picked = null
}
