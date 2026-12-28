import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site/seo'

/** abita.app/robots.txt: the website is open to search engines; the admin page and API are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/curriculum-admin'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
