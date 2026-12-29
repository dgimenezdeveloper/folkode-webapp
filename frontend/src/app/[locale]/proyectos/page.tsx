import type { Metadata } from 'next'
import Link from 'next/link'
import { metadataDe } from '@/lib/seo'
import { notFound } from 'next/navigation'
import { esLocale, rutaDe } from '@/i18n/rutas'
import { textos } from '@/content/textos'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import TarjetaDeCaso from '@/components/casos/TarjetaDeCaso'
import { casosEn } from '@/content/casos'
import { ExternalLink, ArrowLeft } from 'lucide-react'

type Props = { params: Promise<{ locale: string }> }

async function idioma(params: Props['params']) {
  const { locale } = await params
  if (!esLocale(locale)) notFound()
  return locale
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return metadataDe(await idioma(params), 'proyectos')
}

const masProyectos = [
  {
    id: 'geomuseo',
    title: 'Geomuseo',
    shortDesc: { es: 'Página institucional para museo de geología', en: 'Institutional website for a geology museum' },
    technologies: ['Next.js', 'Tailwind CSS', 'TypeScript'],
    liveUrl: 'https://geo-museo.vercel.app/',
  },
  {
    id: 'luminova',
    title: 'Luminova',
    shortDesc: { es: 'Software ERP de ensamblado de luminarias y control de inventario', en: 'ERP software for lighting assembly and inventory control' },
    technologies: ['React', 'Python', 'Django', 'PostgreSQL'],
    liveUrl: 'https://luminovaerp.pythonanywhere.com/',
  },
  {
    id: 'radiogo',
    title: 'RadioGo',
    shortDesc: { es: 'Plataforma de streaming de radio y entretenimiento', en: 'Radio and entertainment streaming platform' },
    technologies: ['React', 'Node.js', 'Socket.io'],
    liveUrl: 'https://radiogo.com.ar/',
  },
  {
    id: 'andet',
    title: 'Andet',
    shortDesc: { es: 'E-commerce de productos industriales de servicios eléctricos', en: 'E-commerce for industrial electrical service products' },
    technologies: ['React', 'Django', 'PostgreSQL'],
    liveUrl: 'https://demo-andet-ecommerce.onrender.com/',
  },
  {
    id: 'cocina-sin-tacc',
    title: 'Mi Cocina Sin TACC',
    shortDesc: { es: 'Landing page para recetas y productos sin gluten', en: 'Landing page for gluten-free recipes and products' },
    technologies: ['React', 'Node.js'],
    liveUrl: 'https://micocinasintacc.vercel.app/',
  },
  {
    id: 'moonlight',
    title: 'Moonlight Eventos',
    shortDesc: { es: 'Landing page para organización de eventos sociales y corporativos', en: 'Landing page for social and corporate event planning' },
    technologies: ['Next.js', 'Tailwind CSS'],
    liveUrl: 'https://moonlight-eventos.vercel.app/',
  },
]

export default async function ProyectosPage({ params }: Props) {
  const locale = await idioma(params)
  const t = textos(locale).proyectos

  return (
    <>
      <Navbar locale={locale} />
      <main id="contenido" tabIndex={-1} className="pt-32 pb-24 bg-[var(--color-bg-base)]">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="mb-12">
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
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--color-text-primary)] mb-4">
              {t.titulo}
            </h1>
            <p className="text-base text-[var(--color-text-secondary)] max-w-2xl">
              {t.bajada}
            </p>
          </div>

          <section aria-labelledby="casos" className="mb-16">
            <h2 id="casos" className="text-2xl font-bold text-[var(--color-text-primary)] mb-6">
              {textos(locale).casos.titulo}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {casosEn(locale).map((caso, indice) => (
                <TarjetaDeCaso key={caso.slug} caso={caso} prioridad={indice === 0} locale={locale} />
              ))}
            </div>
          </section>

          <section aria-labelledby="mas-proyectos">
            <h2 id="mas-proyectos" className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              {t.mas}
            </h2>
            <ul className="divide-y divide-[var(--color-border-subtle)] border-y border-[var(--color-border-subtle)]">
              {masProyectos.map((project) => (
                <li key={project.id} className="grid gap-2 py-5 md:grid-cols-12 md:items-center md:gap-4">
                  <div className="md:col-span-5">
                    <h3 className="text-lg font-bold text-[var(--color-text-primary)]">{project.title}</h3>
                    <p className="text-sm text-[var(--color-text-secondary)]">{project.shortDesc[locale]}</p>
                  </div>
                  <p className="md:col-span-5 text-sm text-[var(--color-text-muted)]">{project.technologies.join(', ')}</p>
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.visitarDe(project.title)}
                    className="md:col-span-2 md:justify-self-end inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-brand-green)]"
                  >
                    {t.visitar}
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <Footer locale={locale} />
    </>
  )
}