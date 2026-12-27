'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/*
 * "Read to me" for the big reader: the browser's own voice (Web Speech: free, works offline on Chromebooks)
 * reads the card one paragraph at a time and marks the paragraph being read (data-reading, see globals.css),
 * so a kid can follow along. One utterance per paragraph also dodges Chrome cutting long speech off.
 */

/** What is read, in page order: title, section labels, paragraphs and list items (not [data-noread] ones). */
const READABLE = 'h1, h2, h3, p, li'

/** The friendliest English voice this device has (the "natural" / online ones sound far less robotic). */
function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'))
  const rank = (v: SpeechSynthesisVoice) => {
    const n = v.name.toLowerCase()
    if (n.includes('natural')) return 0
    if (n.includes('google') && n.includes('us')) return 1
    if (/aria|jenny|samantha|ava|allison|zira/.test(n)) return 2
    if (n.includes('google')) return 3
    return v.lang === 'en-US' ? 4 : 5
  }
  return voices.sort((a, b) => rank(a) - rank(b))[0] ?? null
}

/** Emoji (built at runtime: the project targets ES2017, which has no \p{} in regex literals). */
const EMOJI = new RegExp('\\p{Extended_Pictographic}|\\uFE0F|\\u200D', 'gu')

/** Speakable text: emoji and arrows say nothing useful out loud. */
const speakable = (el: Element) =>
  (el.textContent ?? '')
    .replace(EMOJI, '')
    .replace(/[→←↺▾▸]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export function useReadAloud(container: React.RefObject<HTMLElement>, cardKey: string) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [reading, setReading] = useState(false)
  const runRef = useRef(0)

  const clearMark = useCallback(() => {
    container.current?.querySelectorAll('[data-reading]').forEach((el) => el.removeAttribute('data-reading'))
  }, [container])

  const stop = useCallback(() => {
    runRef.current += 1 // any utterance still finishing belongs to an old run and does nothing
    if (supported) window.speechSynthesis.cancel()
    clearMark()
    setReading(false)
  }, [supported, clearMark])

  const start = useCallback(() => {
    if (!supported || !container.current) return
    stop()
    const run = runRef.current
    // Skip an element that sits inside another readable one (a <p> inside an <li>), so nothing is read twice.
    const els = Array.from(container.current.querySelectorAll(READABLE)).filter(
      (el) => speakable(el) && !el.closest('[data-noread]') && !el.parentElement?.closest(READABLE)
    )
    if (!els.length) return
    const voice = pickVoice()
    setReading(true)
    const say = (i: number) => {
      if (run !== runRef.current) return
      clearMark()
      if (i >= els.length) {
        setReading(false)
        return
      }
      const el = els[i]
      el.setAttribute('data-reading', '')
      el.scrollIntoView({ block: 'center', behavior: 'smooth' })
      const u = new SpeechSynthesisUtterance(speakable(el))
      if (voice) u.voice = voice
      u.lang = voice?.lang ?? 'en-US'
      u.rate = 0.92 // a touch slower than adult speech
      u.pitch = 1.05
      u.onend = () => say(i + 1)
      u.onerror = () => say(i + 1)
      window.speechSynthesis.speak(u)
    }
    say(0)
  }, [supported, container, stop, clearMark])

  // A new card, or leaving the reader, stops the voice.
  useEffect(() => stop, [cardKey, stop])

  // Some browsers load their voices late: ask once so they're ready by the first tap.
  useEffect(() => {
    if (supported) window.speechSynthesis.getVoices()
  }, [supported])

  return { supported, reading, start, stop }
}
