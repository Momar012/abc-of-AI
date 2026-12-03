/**
 * Welcome video shown first on a kid's first visit and from the 🚀 Start Here hub.
 * Paste any YouTube link (watch, youtu.be or embed). Empty = "video coming soon".
 */
export const WELCOME_VIDEO_URL = 'https://youtu.be/GRH4Z_T2pK0'

/** Short second video, shown right before the tour: why the tour and missions are worth doing. */
export const WHY_VIDEO_URL = 'https://youtu.be/HCMHj-WHfiE'

/** Pull the 11-char video id out of any common YouTube link. */
export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([\w-]{11})/)
  return m ? m[1] : null
}

/** A line that is only a YouTube link (lesson cards turn these into a video player). */
export function isYouTubeLine(line: string): boolean {
  const t = line.trim()
  return /^https?:\/\/(www\.)?(youtu\.be|youtube\.com|m\.youtube\.com)\/\S+$/.test(t) && !!youtubeId(t)
}

/** Privacy-friendly embed: captions on, no suggestions from other channels. */
export function welcomeEmbedUrl(url: string = WELCOME_VIDEO_URL): string | null {
  const id = youtubeId(url)
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&cc_load_policy=1&playsinline=1` : null
}
