import type { Metadata } from 'next'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'

export const metadata: Metadata = { title: 'Página no encontrada' }

export default function NoEncontrada() {
  return (
    <>
      <Navbar />
      <main className="min-h-[70vh] flex items-center justify-center px-4 pt-32 pb-24 bg-[var(--color-bg-base)] text-center">
        <div className="space-y-4">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text-primary)]">No encontramos esta página</h1>
          <p className="text-[var(--color-text-secondary)]">Puede que la dirección esté mal escrita o que la página ya no exista.</p>
          <Link href="/" className="btn btn-primary px-6 py-3 text-sm">
            Volver al inicio
          </Link>
        </div>
      </main>
      <Footer />
    </>
  )
}
