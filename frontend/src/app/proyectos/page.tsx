import type { Metadata } from 'next'
import Link from 'next/link'
import { metadataCompartido } from '@/lib/seo'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import TarjetaDeCaso from '@/components/casos/TarjetaDeCaso'
import { casos } from '@/content/casos'
import { ExternalLink, ArrowLeft } from 'lucide-react'

const TITULO = 'Proyectos y casos de éxito'
const DESCRIPCION =
  'Proyectos de Folkode: sitios institucionales, software de gestión, plataformas multimedia y e-commerce desarrollados a medida para nuestros clientes.'

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  alternates: { canonical: '/proyectos' },
  ...metadataCompartido({ titulo: `${TITULO} | Folkode`, descripcion: DESCRIPCION, ruta: '/proyectos' }),
}

const masProyectos = [
  {
    id: 'geomuseo',
    title: 'Geomuseo',
    shortDesc: 'Página institucional para museo de geología',
    technologies: ['Next.js', 'Tailwind CSS', 'TypeScript'],
    liveUrl: 'https://geo-museo.vercel.app/',
  },
  {
    id: 'luminova',
    title: 'Luminova',
    shortDesc: 'Software ERP de ensamblado de luminarias y control de inventario',
    technologies: ['React', 'Python', 'Django', 'PostgreSQL'],
    liveUrl: 'https://luminovaerp.pythonanywhere.com/',
  },
  {
    id: 'radiogo',
    title: 'RadioGo',
    shortDesc: 'Plataforma de streaming de radio y entretenimiento',
    technologies: ['React', 'Node.js', 'Socket.io'],
    liveUrl: 'https://radiogo.com.ar/',
  },
  {
    id: 'andet',
    title: 'Andet',
    shortDesc: 'E-commerce de productos industriales de servicios eléctricos',
    technologies: ['React', 'Django', 'PostgreSQL'],
    liveUrl: 'https://demo-andet-ecommerce.onrender.com/',
  },
  {
    id: 'cocina-sin-tacc',
    title: 'Mi Cocina Sin TACC',
    shortDesc: 'Landing page para recetas y productos sin gluten',
    technologies: ['React', 'Node.js'],
    liveUrl: 'https://micocinasintacc.vercel.app/',
  },
  {
    id: 'moonlight',
    title: 'Moonlight Eventos',
    shortDesc: 'Landing page para organización de eventos sociales y corporativos',
    technologies: ['Next.js', 'Tailwind CSS'],
    liveUrl: 'https://moonlight-eventos.vercel.app/',
  },
]

export default function ProyectosPage() {
  return (
    <>
      <Navbar />
      <main className="pt-32 pb-24 bg-[var(--color-bg-base)]">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="mb-12">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-brand-green)] hover:underline mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al inicio
            </Link>
            <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase block mb-2">
              Portafolio
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--color-text-primary)] mb-4">
              Proyectos
            </h1>
            <p className="text-base text-[var(--color-text-secondary)] max-w-2xl">
              Explorá las soluciones digitales y sistemas a medida que desarrollamos para nuestros clientes.
            </p>
          </div>

          <section aria-labelledby="casos" className="mb-16">
            <h2 id="casos" className="text-2xl font-bold text-[var(--color-text-primary)] mb-6">
              Casos de estudio
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {casos.map((caso, indice) => (
                <TarjetaDeCaso key={caso.slug} caso={caso} prioridad={indice === 0} />
              ))}
            </div>
          </section>

          <section aria-labelledby="mas-proyectos">
            <h2 id="mas-proyectos" className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
              Más proyectos
            </h2>
            <ul className="divide-y divide-[var(--color-border-subtle)] border-y border-[var(--color-border-subtle)]">
              {masProyectos.map((project) => (
                <li key={project.id} className="grid gap-2 py-5 md:grid-cols-12 md:items-center md:gap-4">
                  <div className="md:col-span-5">
                    <h3 className="text-lg font-bold text-[var(--color-text-primary)]">{project.title}</h3>
                    <p className="text-sm text-[var(--color-text-secondary)]">{project.shortDesc}</p>
                  </div>
                  <p className="md:col-span-5 text-sm text-[var(--color-text-muted)]">{project.technologies.join(', ')}</p>
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visitar sitio de ${project.title}`}
                    className="md:col-span-2 md:justify-self-end inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-brand-green)]"
                  >
                    Visitar sitio
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}