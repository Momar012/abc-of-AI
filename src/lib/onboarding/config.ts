/**
 * Welcome video shown first on a kid's first visit and from the 🚀 Start Here hub.
 * Paste any YouTube link (watch, youtu.be or embed). Empty = "video coming soon".
 */
export const WELCOME_VIDEO_URL = 'https://youtu.be/zDJVLcwQZiU'

/** Pull the 11-char video id out of any common YouTube link. */
export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([\w-]{11})/)
  return m ? m[1] : null
}

/** Privacy-friendly embed: captions on, no suggestions from other channels. */
export function welcomeEmbedUrl(): string | null {
  const id = youtubeId(WELCOME_VIDEO_URL)
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&cc_load_policy=1&playsinline=1` : null
}
