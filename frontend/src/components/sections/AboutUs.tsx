import { textos } from '@/content/textos'
import type { Locale } from '@/i18n/rutas'
export default function AboutUs({ locale = 'es' }: { locale?: Locale }) {
  const t = textos(locale).metodo

  return (
    <section id="como-trabajamos" className="py-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {t.pasos.map((step, indice) => (
            <div key={step.titulo} className="card-clean flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-[var(--color-brand-green)] font-mono block mb-3">
                  {String(indice + 1).padStart(2, '0')}
                </span>
                <h3 className="text-lg font-bold text-[var(--color-text-primary)] mb-2">
                  {step.titulo}
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  {step.detalle}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}