import type { Metadata } from 'next'
import Documento from '@/components/Documento'
import { metadataRaiz } from '@/lib/seo'
import Panel from './Panel'

export { viewport } from '@/components/Documento'
export const metadata: Metadata = { ...metadataRaiz('es'), robots: { index: false, follow: false } }

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Documento lang="es">
      <Panel>{children}</Panel>
    </Documento>
  )
}
