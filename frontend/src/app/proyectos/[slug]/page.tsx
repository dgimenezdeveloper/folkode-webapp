import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import DiagramaGenerico from '@/components/casos/DiagramaGenerico'
import { buscarCaso, casos } from '@/content/casos'
import { metadataCompartido } from '@/lib/seo'

type Props = { params: Promise<{ slug: string }> }

// Solo existen los casos del archivo: cualquier otro slug es un 404.
export const dynamicParams = false

export function generateStaticParams() {
  return casos.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const caso = buscarCaso((await params).slug)
  if (!caso) return {}
  const ruta = `/proyectos/${caso.slug}`
  return {
    title: caso.nombre,
    description: caso.problema,
    alternates: { canonical: ruta },
    ...metadataCompartido({ titulo: `${caso.nombre} | Folkode`, descripcion: caso.problema, ruta }),
  }
}

export default async function PaginaDeCaso({ params }: Props) {
  const caso = buscarCaso((await params).slug)
  if (!caso) notFound()

  const siguiente = casos[(casos.indexOf(caso) + 1) % casos.length]
  const ficha = [
    ['Estado', caso.estado],
    ['Rol', caso.rol],
    ['Período', caso.periodo],
    ['Tecnologías', caso.stack.join(', ')],
  ]

  return (
    <>
      <Navbar />
      <main className="pt-32 pb-24 bg-[var(--color-bg-base)]">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl space-y-14">
          <div>
            <Link href="/proyectos" className="inline-flex items-center gap-2 py-2 text-sm font-semibold text-[var(--color-brand-green)] hover:underline mb-4">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Volver a proyectos
            </Link>
            <div className="grid lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7">
                <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--color-text-primary)] mb-3">{caso.nombre}</h1>
                <p className="text-lg text-[var(--color-text-secondary)] mb-4">{caso.queEs}</p>
                <p className="text-base text-[var(--color-text-secondary)] leading-relaxed">{caso.problema}</p>
                {caso.confidencial && (
                  <p className="mt-4 text-sm text-[var(--color-text-muted)]">
                    Proyecto bajo acuerdo de confidencialidad: no publicamos el nombre del cliente ni capturas.
                  </p>
                )}
                {caso.enlace && (
                  <a href={caso.enlace} target="_blank" rel="noopener noreferrer" className="btn btn-outline text-sm mt-6 px-5 py-2.5 inline-flex items-center gap-2">
                    Ver sitio
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>
              <dl className="lg:col-span-5 divide-y divide-[var(--color-border-subtle)] border-y border-[var(--color-border-subtle)]">
                {ficha.map(([dato, valor]) => (
                  <div key={dato} className="grid grid-cols-[6.5rem_1fr] gap-4 py-3">
                    <dt className="text-sm text-[var(--color-text-muted)]">{dato}</dt>
                    <dd className="text-sm text-[var(--color-text-primary)]">{valor}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <section className="grid lg:grid-cols-12 gap-6">
            <h2 className="lg:col-span-4 text-xl font-bold text-[var(--color-text-primary)]">Qué hicimos</h2>
            <ul className="lg:col-span-8 list-disc pl-5 space-y-3 text-[var(--color-text-secondary)]">
              {caso.queHicimos.map((punto) => (
                <li key={punto}>{punto}</li>
              ))}
            </ul>
          </section>

          {caso.queSigue && (
            <section className="grid lg:grid-cols-12 gap-6">
              <h2 className="lg:col-span-4 text-xl font-bold text-[var(--color-text-primary)]">Qué sigue</h2>
              <p className="lg:col-span-8 text-[var(--color-text-secondary)] leading-relaxed">{caso.queSigue}</p>
            </section>
          )}

          {caso.capturas.map((captura) => (
            <figure key={captura.src} className="space-y-2">
              <Image
                src={captura.src}
                alt={captura.alt}
                width={captura.ancho}
                height={captura.alto}
                sizes="(max-width: 1024px) 100vw, 1024px"
                className="w-full h-auto rounded-xl border border-[var(--color-border-subtle)]"
              />
              <figcaption aria-hidden="true" className="text-sm text-[var(--color-text-muted)]">{captura.alt}</figcaption>
            </figure>
          ))}

          {caso.confidencial && (
            <figure className="space-y-2">
              <div className="relative h-64 sm:h-40 card-clean">
                <DiagramaGenerico />
              </div>
              <figcaption className="text-sm text-[var(--color-text-muted)]">
                Esquema general: el equipo del cliente usa la aplicación web, que se comunica con una API y su base de datos.
              </figcaption>
            </figure>
          )}

          <div className="card-clean p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-lg font-bold text-[var(--color-text-primary)]">¿Necesitás algo parecido?</p>
            <Link href="/#contacto" className="btn btn-primary px-6 py-3 text-sm">
              Contanos tu proyecto
            </Link>
          </div>

          <Link href={`/proyectos/${siguiente.slug}`} className="block border-t border-[var(--color-border-subtle)] pt-6 hover:text-[var(--color-brand-green)]">
            <span className="text-sm text-[var(--color-text-muted)] block">Siguiente caso</span>
            <span className="text-xl font-bold">{siguiente.nombre}</span>
          </Link>
        </div>
      </main>
      <Footer />
    </>
  )
}
