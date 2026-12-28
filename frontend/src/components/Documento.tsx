import type { Viewport } from 'next'
import '@/app/globals.css'
import { montserrat, plusJakartaSans } from '@/app/fuentes'

export const viewport: Viewport = {
  themeColor: '#060912',
  width: 'device-width',
  initialScale: 1,
}

/** Etiquetas raíz compartidas por los layouts raíz (sitio público, panel y 404 global). */
export default function Documento({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <html lang={lang} className={`dark ${montserrat.variable} ${plusJakartaSans.variable}`}>
      <body className="font-sans antialiased min-h-screen bg-[var(--color-canvas)] text-[var(--color-text-primary)] selection:bg-[var(--color-brand-moss)] selection:text-[var(--color-text-inverse)]">
        {children}
      </body>
    </html>
  )
}
