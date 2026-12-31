import type { Metadata } from 'next'
import Link from 'next/link'
import { metadataDe } from '@/lib/seo'
import { notFound } from 'next/navigation'
import { esLocale, rutaDe } from '@/i18n/rutas'
import { textos } from '@/content/textos'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import Team from '@/components/sections/Team'
import { Calendar, Users, Coffee, ArrowLeft } from 'lucide-react'
import { publicService } from '@/services/public.service'

type Props = { params: Promise<{ locale: string }> }

export const dynamicParams = false
export const revalidate = 120

async function idioma(params: Props['params']) {
  const { locale } = await params
  if (!esLocale(locale)) notFound()
  return locale
}

const ICONOS_DE_HITOS = [Coffee, Calendar, Users]

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return metadataDe(await idioma(params), 'nosotros')
}

export default async function NosotrosPage({ params }: Props) {
  const locale = await idioma(params)
  const t = textos(locale).nosotros
  const teamMembers = await publicService.getTeam()

  return (
    <>
      <Navbar locale={locale} />
      <main id="contenido" tabIndex={-1} className="pt-32 pb-24 bg-[var(--color-bg-base)]">
        <div className="container mx-auto px-4 sm:px-6 max-w-4xl space-y-16">

          <div>
            <Link
              href={rutaDe(locale, '/')}
              className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-[var(--color-brand-green)] hover:underline mb-3"
            >
              <ArrowLeft className="w-4 h-4" />
              {textos(locale).volverAlInicio}
            </Link>
            <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase block mb-2">
              {t.antetitulo}
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--color-text-primary)] mb-6">
              {t.titulo}
            </h1>
            <p className="text-lg text-[var(--color-text-secondary)] leading-relaxed">
              {t.bajada}
            </p>
          </div>

          {/* Origen de Folkode */}
          <section className="card-clean p-8 space-y-6">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
              {t.origen.titulo}
            </h2>
            {t.origen.parrafos.map((parrafo) => (
              <p key={parrafo} className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                {parrafo}
              </p>
            ))}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[var(--color-border-subtle)]">
              {t.origen.hitos.map((hito, indice) => {
                const Icono = ICONOS_DE_HITOS[indice]
                return (
                  <div key={hito.titulo} className="p-4 rounded-md bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-center">
                    <Icono className="w-5 h-5 text-[var(--color-brand-green)] mx-auto mb-2" />
                    <span className="text-xs font-bold text-[var(--color-text-primary)] block">{hito.titulo}</span>
                    <span className="text-xs text-[var(--color-text-muted)]">{hito.detalle}</span>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Nuestro Nombre */}
          <section className="space-y-6">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
              {t.nombre.titulo}
            </h2>
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="card-clean p-6">
                <h3 className="text-lg font-bold text-[var(--color-brand-green)] mb-2">
                  {t.nombre.fol.titulo}
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  {t.nombre.fol.detalle}
                </p>
              </div>
              <div className="card-clean p-6">
                <h3 className="text-lg font-bold text-[var(--color-brand-green)] mb-2">
                  {t.nombre.kode.titulo}
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  {t.nombre.kode.detalle}
                </p>
              </div>
            </div>
          </section>

          {/* La Cruz Pampa */}
          <section className="card-clean p-8 space-y-6">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">
              {t.cruz.titulo}
            </h2>
            <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
              {t.cruz.detalle}
            </p>
            <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-[var(--color-border-subtle)]">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                  {t.cruz.geometria.titulo}
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  {t.cruz.geometria.detalle}
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                  {t.cruz.colores.titulo}
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  <strong className="text-[var(--color-brand-green)]">{t.cruz.colores.verde.nombre}</strong> {t.cruz.colores.verde.detalle}<br />
                  <strong className="text-[var(--color-text-primary)]">{t.cruz.colores.azul.nombre}</strong> {t.cruz.colores.azul.detalle}
                </p>
              </div>
            </div>
          </section>

        </div>

        <Team locale={locale} miembros={teamMembers} />

        <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
          <div className="text-center pt-8">
            <Link href={rutaDe(locale, '/#contacto')} className="btn btn-primary px-8 py-3.5">
              {t.cta}
            </Link>
          </div>
        </div>
      </main>
      <Footer locale={locale} />
    </>
  )
}