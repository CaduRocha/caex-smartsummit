import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import './globals.css'

export const metadata: Metadata = {
  title: 'CAEX · Smart Summit',
  description: 'Portal de gestão e patrocinadores do Smart Summit',
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: 'CAEX', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#000049',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={GeistSans.className}>
      <body>{children}</body>
    </html>
  )
}
