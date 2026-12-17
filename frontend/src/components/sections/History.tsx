import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

export default function History() {
  return (
    <section id="nosotros" className="py-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="card-clean p-8 sm:p-12">
          <div className="grid lg:grid-cols-12 gap-8 items-center">

            <div className="lg:col-span-7 space-y-4">
              <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase block">
                Raíces & Propósito
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[var(--color-text-primary)]">
                Nuestra Historia
              </h2>
              <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                Folkode nació en julio de 2025 de cursadas universitarias, mates compartidos y noches de programación en Discord. Compañeros con habilidades diversas decidimos asociarnos para trabajar de manera horizontal, colaborativa y transparente.
              </p>
              <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                Unimos <strong className="text-[var(--color-text-primary)]">Fol</strong> (folclore, raíces culturales e identidad argentina) y <strong className="text-[var(--color-text-primary)]">Kode</strong> (código limpio e innovación tecnológica).
              </p>
              <div className="pt-2">
                <Link
                  href="/nosotros"
                  className="btn btn-outline text-sm px-6 py-2.5 inline-flex items-center gap-2"
                >
                  Conocé nuestra historia completa
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[var(--color-bg-elevated)] p-6 rounded-lg border border-[var(--color-border-subtle)] space-y-4">
              <h3 className="text-base font-bold text-[var(--color-text-primary)]">
                La Cruz Pampa
              </h3>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                Inspirada en la histórica «Guarda del Cacique», motivo decorativo ancestral de los pueblos originarios de nuestra región pampeana y patagónica.
              </p>
              <div className="space-y-2 pt-2 border-t border-[var(--color-border-subtle)]">
                <div className="flex items-center gap-2.5 text-xs text-[var(--color-text-secondary)]">
                  <span className="w-3 h-3 rounded-full bg-[var(--color-brand-green)] shrink-0" />
                  <span><strong className="text-[var(--color-text-primary)]">Verde Folkode:</strong> Crecimiento, sostenibilidad y evolución técnica.</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-[var(--color-text-secondary)]">
                  <span className="w-3 h-3 rounded-full bg-[var(--color-brand-blue)] shrink-0" />
                  <span><strong className="text-[var(--color-text-primary)]">Azul Petrolito:</strong> Confianza, solidez y visión de futuro.</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  )
}