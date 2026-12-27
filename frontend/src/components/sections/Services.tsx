import { textos } from '@/content/textos'
import type { Locale } from '@/i18n/rutas'
import { Globe, Database, ShoppingBag, Cpu } from 'lucide-react'

const ICONOS = [Globe, Database, ShoppingBag, Cpu]

export default function Services({ locale = 'es' }: { locale?: Locale }) {
  const t = textos(locale).servicios

  return (
    <section id="servicios" className="py-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="text-center mb-12">
          <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase mb-2 block">
            {t.antetitulo}
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[var(--color-text-primary)] mb-4">
            {t.titulo}
          </h2>
          <p className="text-[var(--color-text-secondary)] text-base max-w-2xl mx-auto">
            {t.bajada}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {t.lista.map((service, indice) => {
            const Icon = ICONOS[indice]
            return (
              <div
                key={service.titulo}
                className="card-clean flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[var(--color-brand-green)] mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-2">
                    {service.titulo}
                  </h3>
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    {service.detalle}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}