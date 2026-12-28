import type { Metadata, Viewport } from 'next'
import './globals.css'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site/seo'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'ABITA: Learn AI by Building AI', template: '%s | ABITA' },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: 'AImySchool' }],
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_GB', url: '/' },
  twitter: { card: 'summary_large_image' },
  // Google Search Console ownership check for abita.app.
  verification: { google: 'i_lU8UNJXtP4HXf1x7ay6cXf7onX_ENpNDHAz9Snc6o' },
  icons: {
    icon: 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>%F0%9F%A4%96</text></svg>',
  },
}

const FONTS_CSS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Nunito:wght@600;700;800&display=swap'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Fonts load without holding up the first paint: the stylesheet starts as media="print" (not render-blocking)
            and switches to all screens once it has loaded. Text shows in the system font for a moment on slow networks. */}
        <link rel="preload" as="style" href={FONTS_CSS} />
        <link id="abita-fonts" rel="stylesheet" href={FONTS_CSS} media="print" suppressHydrationWarning />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var l=document.getElementById('abita-fonts');if(!l)return;var on=function(){l.media='all'};if(l.sheet)on();else l.addEventListener('load',on)})()",
          }}
        />
        <noscript>
          <link rel="stylesheet" href={FONTS_CSS} />
        </noscript>
      </head>
      <body className="font-body antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  )
}
