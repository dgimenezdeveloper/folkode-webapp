import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import TarjetaDeCaso from '@/components/casos/TarjetaDeCaso'
import { casos } from '@/content/casos'

export default function Projects() {
  return (
    <section id="proyectos" className="py-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[var(--color-text-primary)]">
            Casos de estudio
          </h2>
          <Link
            href="/proyectos"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-green)] hover:text-[var(--color-brand-green-hover)] transition-colors"
          >
            Ver todos los proyectos
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {casos.map((caso) => (
            <TarjetaDeCaso key={caso.slug} caso={caso} />
          ))}
        </div>
      </div>
    </section>
  )
}
