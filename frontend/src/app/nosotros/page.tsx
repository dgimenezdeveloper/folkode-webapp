import type { Metadata } from 'next'
import Link from 'next/link'
import { metadataCompartido } from '@/lib/seo'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import Team from '@/components/sections/Team'
import { Calendar, Users, Coffee, ArrowLeft } from 'lucide-react'

const TITULO = 'Sobre nosotros e historia'
const DESCRIPCION =
  'Conocé la historia de Folkode, un equipo nacido del trabajo colectivo universitario, el equipo, el significado de nuestro nombre y la simbología de la Cruz Pampa.'

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  alternates: { canonical: '/nosotros' },
  ...metadataCompartido({ titulo: `${TITULO} | Folkode`, descripcion: DESCRIPCION, ruta: '/nosotros' }),
}

export default function NosotrosPage() {
  return (
    <>
      <Navbar />
      <main className="pt-32 pb-24 bg-[var(--color-bg-base)]">
        <div className="container mx-auto px-4 sm:px-6 max-w-4xl space-y-16">

          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-brand-green)] hover:underline mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al inicio
            </Link>
            <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase block mb-2">
              Identidad Folkode
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--color-text-primary)] mb-6">
              Nuestra Historia & Cultura
            </h1>
            <p className="text-lg text-[var(--color-text-secondary)] leading-relaxed">
              Un proyecto nacido del trabajo colectivo universitario para transformar necesidades complejas en soluciones digitales transparentes y confiables.
            </p>
          </div>

          {/* Origen de Folkode */}
          <section className="card-clean p-8 space-y-6">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
              El Origen
            </h2>
            <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
              Durante principios de julio de 2025, lo que al principio eran charlas sueltas entre cursadas universitarias, mateadas improvisadas y noches de programación en Discord se fue transformando en una idea compartida.
            </p>
            <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
              Éramos compañeros con habilidades complementarias —diseño UX/UI, programación frontend, desarrollo backend y arquitectura de software— con una convicción común: queríamos trabajar de forma colaborativa, sin estructuras rígidas, creando soluciones para problemas reales.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[var(--color-border-subtle)]">
              <div className="p-4 rounded-md bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-center">
                <Coffee className="w-5 h-5 text-[var(--color-brand-green)] mx-auto mb-2" />
                <span className="text-xs font-bold text-[var(--color-text-primary)] block">Mate & Code</span>
                <span className="text-[11px] text-[var(--color-text-muted)]">Cultura horizontal</span>
              </div>
              <div className="p-4 rounded-md bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-center">
                <Calendar className="w-5 h-5 text-[var(--color-brand-green)] mx-auto mb-2" />
                <span className="text-xs font-bold text-[var(--color-text-primary)] block">21 de Julio de 2025</span>
                <span className="text-[11px] text-[var(--color-text-muted)]">Reunión fundacional</span>
              </div>
              <div className="p-4 rounded-md bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-center">
                <Users className="w-5 h-5 text-[var(--color-brand-green)] mx-auto mb-2" />
                <span className="text-xs font-bold text-[var(--color-text-primary)] block">Colaboración</span>
                <span className="text-[11px] text-[var(--color-text-muted)]">Propósito común</span>
              </div>
            </div>
          </section>

          {/* Nuestro Nombre */}
          <section className="space-y-6">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
              Nuestro Nombre
            </h2>
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="card-clean p-6">
                <h3 className="text-lg font-bold text-[var(--color-brand-green)] mb-2">
                  «Fol» (Folclore)
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  Evoca la riqueza cultural, la diversidad y las raíces que atraviesan nuestra identidad. Es el reflejo de las historias, saberes y tradiciones que nos conectan con nuestra tierra y con las personas.
                </p>
              </div>
              <div className="card-clean p-6">
                <h3 className="text-lg font-bold text-[var(--color-brand-green)] mb-2">
                  «Kode» (Code)
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  El lenguaje universal de la tecnología y la innovación: la herramienta con la que transformamos ideas en soluciones digitales confiables, ordenadas y de alto impacto.
                </p>
              </div>
            </div>
          </section>

          {/* La Cruz Pampa */}
          <section className="card-clean p-8 space-y-6">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
              Simbología: La Cruz Pampa
            </h2>
            <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
              Es un motivo decorativo ancestral originario de la región pampeana y patagónica de Argentina, presente en la cultura mapuche y tehuelche. Históricamente conocida como la «Guarda del Cacique», simboliza liderazgo, jerarquía comunitaria y conexión territorial.
            </p>
            <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-[var(--color-border-subtle)]">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                  Cosmovisión y Geometría
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  Los rombos y su simetría representan los puntos cardinales y la unión de la comunidad a través del equilibrio.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                  Colores de Identidad
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  <strong className="text-[var(--color-brand-green)]">Verde Folkode (#a3b18a):</strong> Crecimiento, sostenibilidad y evolución técnica.<br />
                  <strong className="text-[var(--color-text-primary)]">Azul Petrolito (#003d5b):</strong> Confianza, solidez y visión de futuro.
                </p>
              </div>
            </div>
          </section>

        </div>

        <Team />

        <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
          <div className="text-center pt-8">
            <Link href="/#contacto" className="btn btn-primary px-8 py-3.5">
              Conversemos sobre tu proyecto
            </Link>
          </div>

        </div>
      </main>
      <Footer />
    </>
  )
}