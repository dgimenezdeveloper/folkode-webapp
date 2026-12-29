import type { Metadata } from 'next'
import Documento from '@/components/Documento'
import { metadataRaiz } from '@/lib/seo'
import Panel from './Panel'

export { viewport } from '@/components/Documento'
// Solo el panel se instala como app: el manifest no se declara en el sitio público (#335).
export const metadata: Metadata = {
  ...metadataRaiz('es'),
  robots: { index: false, follow: false },
  manifest: '/site.webmanifest',
  appleWebApp: { title: 'Folkode Admin' },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Documento lang="es">
      <Panel>{children}</Panel>
    </Documento>
  )
}
