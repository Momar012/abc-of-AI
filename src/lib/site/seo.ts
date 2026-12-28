/** One place for what search engines and link previews are told about abita.app. */

export const SITE_URL = 'https://abita.app'
export const SITE_NAME = 'ABITA'
export const SITE_DESCRIPTION =
  'ABITA is a free AI learning playground for children aged 9–16. A structured curriculum and hands-on labs let them build, train and test their own AI, with no coding needed.'

/** The pages search engines should list (the app itself is kept out of search results). */
export const PUBLIC_PAGES: Array<{ path: string; priority: number; changeFrequency: 'weekly' | 'monthly' | 'yearly' }> = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/curriculum', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/ai-literacy', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/about', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.4, changeFrequency: 'yearly' },
  { path: '/privacy', priority: 0.2, changeFrequency: 'yearly' },
]

export const FOUNDERS = [
  { name: 'Omar Afzal', linkedin: 'https://www.linkedin.com/in/omarafzal1/' },
  { name: 'Ahmer Mumtaz', linkedin: 'https://www.linkedin.com/in/ahmermumtaz/' },
]
