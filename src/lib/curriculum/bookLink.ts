import { CURRICULUM } from '@/data/curriculum'

/**
 * The QR codes printed in the book. Each one holds abita.app/ch/<number>, which next.config.js sends to
 * /dataset-builder?chapter=<number>: that chapter, card 1, in the big reader.
 * The printed addresses can never change, so /ch/<number> must always keep working.
 */
const PARAM = 'chapter'
const VISIT_KEY = 'abcai_book_visit'

/** The chapter whose title starts with this number ("3. When Rules Fail"), whatever its place in the list. 0 is the introduction (no number). */
function chapterByNumber(n: string | null) {
  if (!n || !/^\d+$/.test(n)) return null
  return CURRICULUM.find((m) => Number(/^\s*(\d+)\./.exec(m.title)?.[1] ?? 0) === Number(n)) ?? null
}

/**
 * The chapter this page was opened on from the book, or null. Answers once: the address is tidied up
 * afterwards, so a refresh keeps the kid on the card they have reached.
 */
export function takeBookChapter(): string | null {
  const url = new URL(window.location.href)
  if (!url.searchParams.has(PARAM)) return null
  const chapter = chapterByNumber(url.searchParams.get(PARAM))
  url.searchParams.delete(PARAM)
  window.history.replaceState(window.history.state, '', url)
  if (!chapter) return null
  try { sessionStorage.setItem(VISIT_KEY, '1') } catch { /* private mode: only a refresh would show the welcome */ }
  return chapter.id
}

/** Came from the book in this tab: the welcome video waits for another visit instead of covering the chapter. */
export function isBookVisit(): boolean {
  if (typeof window === 'undefined') return false
  try { return sessionStorage.getItem(VISIT_KEY) === '1' } catch { return false }
}
