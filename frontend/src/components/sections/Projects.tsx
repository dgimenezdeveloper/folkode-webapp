import Image from 'next/image'
import Link from 'next/link'
import { ExternalLink, ArrowRight } from 'lucide-react'

const featuredProjects = [
  {
    id: 'geomuseo',
    title: 'Geomuseo',
    category: 'Portal Web Institucional',
    description:
      'Plataforma institucional para museo geológico con catálogo interactivo de piezas, agenda de actividades y diseño responsivo.',
    technologies: ['Next.js', 'Tailwind CSS', 'TypeScript'],
    image: '/images/proyectos/geomuseo/geomuseo-01.webp',
    liveUrl: 'https://geo-museo.vercel.app/',
  },
  {
    id: 'luminova',
    title: 'Luminova ERP',
    category: 'Software de Gestión',
    description:
      'Sistema integral para el ensamblado y manufactura de luminarias, trazabilidad de compras, depósito y producción en tiempo real.',
    technologies: ['React', 'Python', 'Django', 'PostgreSQL'],
    image: '/images/proyectos/luminova/login/luminova-login.webp',
    liveUrl: 'https://luminovaerp.pythonanywhere.com/',
  },
  {
    id: 'radiogo',
    title: 'RadioGo Streaming',
    category: 'Plataforma Multimedia',
    description:
      'Aplicación web de streaming en vivo con reproductor continuo de baja latencia, grilla de programación y noticias dinámicas.',
    technologies: ['React', 'Node.js', 'Socket.io'],
    image: '/images/proyectos/radio-go/radio-go-01.webp',
    liveUrl: 'https://radiogo.com.ar/',
  },
]

export default function Projects() {
  return (
    <section id="proyectos" className="py-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
          <div>
            <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase mb-2 block">
              Portafolio
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[var(--color-text-primary)]">
              Casos destacados
            </h2>
          </div>
          <Link
            href="/proyectos"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-green)] hover:text-[var(--color-brand-green-hover)] transition-colors"
          >
            Ver todos los proyectos
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredProjects.map((project) => (
            <article
              key={project.id}
              className="card-clean flex flex-col justify-between overflow-hidden p-0"
            >
              <div className="relative aspect-[16/10] bg-[var(--color-bg-elevated)] w-full overflow-hidden border-b border-[var(--color-border-subtle)]">
                <Image
                  src={project.image}
                  alt={project.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-300 hover:scale-105"
                />
              </div>

              <div className="p-5 flex flex-col flex-1 justify-between">
                <div>
                  <span className="text-xs font-medium text-[var(--color-brand-green)] uppercase tracking-wider block mb-1">
                    {project.category}
                  </span>
                  <h3 className="text-lg font-bold text-[var(--color-text-primary)] mb-2">
                    {project.title}
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed mb-4">
                    {project.description}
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

                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-brand-green)] transition-colors"
                  >
                    Ver sitio online
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}