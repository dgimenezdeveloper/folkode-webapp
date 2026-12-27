import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { metadataCompartido } from '@/lib/seo'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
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

const allProjects = [
  {
    id: 'geomuseo',
    title: 'Geomuseo',
    category: 'CORPORATIVO',
    categoryLabel: 'Corporativo',
    shortDesc: 'Página institucional para museo de geología',
    technologies: ['Next.js', 'Tailwind CSS', 'TypeScript'],
    liveUrl: 'https://geo-museo.vercel.app/',
    image: '/images/proyectos/geomuseo/geomuseo-01.webp',
  },
  {
    id: 'luminova',
    title: 'Luminova',
    category: 'SOFTWARE',
    categoryLabel: 'Software',
    shortDesc: 'Software ERP de ensamblado de luminarias y control de inventario',
    technologies: ['React', 'Python', 'Django', 'PostgreSQL'],
    liveUrl: 'https://luminovaerp.pythonanywhere.com/',
    image: '/images/proyectos/luminova/login/luminova-login.webp',
  },
  {
    id: 'radiogo',
    title: 'RadioGo',
    category: 'MULTIMEDIA',
    categoryLabel: 'Multimedia',
    shortDesc: 'Plataforma de streaming de radio y entretenimiento',
    technologies: ['React', 'Node.js', 'Socket.io'],
    liveUrl: 'https://radiogo.com.ar/',
    image: '/images/proyectos/radio-go/radio-go-01.webp',
  },
  {
    id: 'andet',
    title: 'Andet',
    category: 'ECOMMERCE',
    categoryLabel: 'E-commerce',
    shortDesc: 'E-commerce de productos industriales de servicios eléctricos',
    technologies: ['React', 'Django', 'PostgreSQL'],
    liveUrl: 'https://demo-andet-ecommerce.onrender.com/',
    image: '/images/proyectos/andet/andet-01.webp',
  },
  {
    id: 'cocina-sin-tacc',
    title: 'Mi Cocina Sin TACC',
    category: 'LANDING_PAGE',
    categoryLabel: 'Landing page',
    shortDesc: 'Landing page para recetas y productos sin gluten',
    technologies: ['React', 'Node.js'],
    liveUrl: 'https://micocinasintacc.vercel.app/',
    image: '/images/proyectos/mi-cocina-sin-tacc/cocina-01.webp',
  },
  {
    id: 'moonlight',
    title: 'Moonlight Eventos',
    category: 'LANDING_PAGE',
    categoryLabel: 'Landing page',
    shortDesc: 'Landing page para organización de eventos sociales y corporativos',
    technologies: ['Next.js', 'Tailwind CSS'],
    liveUrl: 'https://moonlight-eventos.vercel.app/',
    image: '/images/proyectos/moonlight-eventos/moonlight-01.webp',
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
              Todos los Proyectos
            </h1>
            <p className="text-base text-[var(--color-text-secondary)] max-w-2xl">
              Explorá las soluciones digitales y sistemas a medida que desarrollamos para nuestros clientes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {allProjects.map((project, indice) => (
              <article key={project.id} className="card-clean p-0 overflow-hidden flex flex-col justify-between">
                <div className="relative aspect-[16/10] bg-[var(--color-bg-elevated)] w-full border-b border-[var(--color-border-subtle)]">
                  <Image
                    src={project.image}
                    alt={project.title}
                    fill
                    priority={indice === 0}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1 justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-[var(--color-brand-green)] uppercase tracking-wider block mb-1">
                      {project.categoryLabel}
                    </span>
                    <h2 className="text-lg font-bold text-[var(--color-text-primary)] mb-2">
                      {project.title}
                    </h2>
                    <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed mb-4">
                      {project.shortDesc}
                    </p>
                  </div>
                  <div>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="text-[11px] px-2 py-0.5 rounded bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-brand-green)] transition-colors"
                      >
                        Visitar sitio
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}