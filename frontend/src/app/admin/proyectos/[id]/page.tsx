import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  puedeEliminarProyectos,
  puedeVerClientesYFinanzas,
} from '@/lib/auth/permisos'
import {
  ArrowLeft,
  Edit2,
  ExternalLink,
  Github,
  Calendar,
  User,
  Folder,
  Globe
} from 'lucide-react'
import { ProjectStatus, ProjectCategory } from '@/lib/db/types'
import { auth } from '@/lib/auth/auth'
import { projectService } from '@/services/project.service'
import DeleteProjectButton from '../DeleteProjectButton'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { ApiError } from '@/services/api'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'

interface PageProps {
  params: Promise<{ id: string }>
}

const statusLabels: Record<ProjectStatus, string> = {
  [ProjectStatus.IN_DEVELOPMENT]: 'En desarrollo',
  [ProjectStatus.COMPLETED]: 'Completado',
  [ProjectStatus.MAINTENANCE]: 'Mantenimiento',
  [ProjectStatus.PAUSED]: 'Pausado'
}

const categoryLabels: Record<ProjectCategory, string> = {
  [ProjectCategory.ECOMMERCE]: 'E-commerce',
  [ProjectCategory.LANDING_PAGE]: 'Landing Page',
  [ProjectCategory.CORPORATIVO]: 'Corporativo',
  [ProjectCategory.MULTIMEDIA]: 'Multimedia',
  [ProjectCategory.WEB]: 'Web',
  [ProjectCategory.SOFTWARE]: 'Software'
}

const statusColors: Record<ProjectStatus, string> = {
  [ProjectStatus.IN_DEVELOPMENT]: 'bg-status-info/10 text-status-info border border-status-info/30',
  [ProjectStatus.COMPLETED]: 'bg-status-success/10 text-status-success border border-status-success/30',
  [ProjectStatus.MAINTENANCE]: 'bg-status-warning/10 text-status-warning border border-status-warning/30',
  [ProjectStatus.PAUSED]: 'bg-surface-elevated text-text-secondary border border-border-subtle'
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { id } = await params
  const session = await auth()
  const token = getAccessToken(session)
  const role = session?.user?.role
  const mostrarClientesYFinanzas = puedeVerClientesYFinanzas(role)
  const puedeEliminar = puedeEliminarProyectos(role)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let project: any = null
  try {
    project = await projectService.getProject(id, token)
  } catch (error) {
    console.error('Error fetching project:', error)
    // Solo un 404 es «no existe»; cualquier otra falla se avisa como error.
    const status = error instanceof ApiError ? error.status : undefined
    if (status !== 404) {
      return <AvisoDeCarga que="los datos del proyecto" status={status} />
    }
  }

  if (!project) {
    notFound()
  }

  const technologies: string[] = project.technologies ?? []

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('es-AR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(new Date(date))
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0
    }).format(amount)
  }

  return (
    <section className="p-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-4 mb-6">
          <Link
            href="/admin/proyectos"
            className="p-2 text-text-secondary hover:text-text-primary hover:bg-surface-elevated rounded-sm border border-border-subtle transition-colors inline-flex items-center mb-0 gap-2 font-medium"
            aria-label="Volver a proyectos"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Link>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-4xl sm:text-5xl font-display font-bold text-text-primary m-0">{project.title}</h1>
              <span className={`px-2.5 py-1 text-xs font-medium rounded-full flex justify-center items-center ${statusColors[project.status as ProjectStatus]}`}>
                {statusLabels[project.status as ProjectStatus]}
              </span>
              {project.featured && (
                <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-status-warning/10 text-status-warning border border-status-warning/30">
                  ⭐ Destacado
                </span>
              )}
            </div>
            <p className="text-text-secondary mt-1">{project.shortDesc || project.description.substring(0, 100)}...</p>
          </div>
        </div>
        <div className="flex gap-2 ml-auto sm:ml-0">
          <Link
            href={`/admin/proyectos/${project.id}/editar`}
            className="inline-flex items-center border border-border-subtle gap-2 px-4 py-2 text-text-primary bg-surface-elevated rounded-sm hover:bg-surface-hover transition-colors font-medium text-sm"
          >
            <Edit2 className="w-4 h-4" aria-hidden="true" />
            <span>Editar</span>
          </Link>
          {puedeEliminar && (
            <DeleteProjectButton
              projectId={project.id}
              projectTitle={project.title}
              redirectTo="/admin/proyectos"
              styles="px-4 border border-border-subtle text-text-secondary hover:text-status-error"
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Images Gallery */}
          {project.images.length > 0 && (
            <div className="bg-surface rounded-md shadow-card border border-border-subtle overflow-hidden">
              <div className="aspect-video relative">
                <Image
                  src={project.images[0].url}
                  alt={project.images[0].alt || project.title}
                  fill
                  className="object-cover"
                />
              </div>
              {project.images.length > 1 && (
                <div className="p-5 border-t border-border-subtle">
                  <p className="text-sm font-medium text-text-muted mb-3">Más imágenes</p>
                  <div className="grid grid-cols-4 gap-3">
                    {project.images.slice(1).map((image: { id: string; url: string; alt?: string }, index: number) => (
                      <div key={image.id} className="aspect-video rounded-sm overflow-hidden border border-border-subtle relative">
                        <Image
                          src={image.url}
                          alt={image.alt || `${project.title} - ${index + 2}`}
                          fill
                          className="object-cover hover:scale-105 transition-transform"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <div className="bg-surface rounded-md shadow-card border border-border-subtle">
            <div className="px-6 py-5 border-b border-border-subtle">
              <h2 className="text-lg font-display font-semibold text-text-primary m-0">Descripción</h2>
            </div>
            <div className="px-6 py-5">
              <p className="text-text-secondary whitespace-pre-wrap leading-relaxed m-0">{project.description}</p>
            </div>
          </div>

          {/* Technologies */}
          {technologies.length > 0 && (
            <div className="bg-surface rounded-md shadow-card border border-border-subtle">
              <div className="px-6 py-5 border-b border-border-subtle">
                <h2 className="text-lg font-display font-semibold text-text-primary m-0">Tecnologías</h2>
              </div>
              <div className="px-6 py-5">
                <div className="flex flex-wrap gap-2">
                  {technologies.map((tech: string) => (
                    <span
                      key={tech}
                      className="px-3 py-1.5 bg-surface-elevated border border-border-subtle text-text-secondary rounded-sm text-sm font-medium"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Sections */}
          {project.sections.length > 0 && (
            <div className="bg-surface rounded-md shadow-card border border-border-subtle">
              <div className="px-6 py-5 border-b border-border-subtle">
                <h2 className="text-lg font-display font-semibold text-text-primary m-0">Secciones del proyecto</h2>
              </div>
              <div className="p-6 space-y-6">
                {project.sections.map((section: { key?: string, title: string, description: string, images?: string[] }, idx: number) => {
                  const parsedImages = section.images ?? []
                  return (
                    <div key={section.key || idx} className="border border-border-subtle rounded-sm p-5 bg-surface-elevated">
                      <h3 className="font-medium text-text-primary m-0">{section.title}</h3>
                      <p className="text-text-secondary mt-2 whitespace-pre-wrap leading-relaxed m-0">{section.description}</p>

                      {parsedImages.length > 0 && (
                        <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-3">
                          {parsedImages.map((imgUrl: string, imgIdx: number) => (
                            <div key={imgIdx} className="aspect-video rounded-sm overflow-hidden border border-border-subtle relative">
                              <Image
                                src={imgUrl}
                                alt={`${section.title} imagen ${imgIdx + 1}`}
                                fill
                                className="object-cover"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Project Info */}
          <div className="bg-surface rounded-md shadow-card border border-border-subtle">
            <div className="p-5 border-b border-border-subtle">
              <h2 className="text-lg font-display font-semibold text-text-primary m-0">Información</h2>
            </div>
            <div className="p-5 space-y-6">
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-surface-elevated rounded-sm border border-border-subtle">
                  <Folder className="w-5 h-5 text-brand-moss" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm mb-0 text-text-muted">Categoría</p>
                  <p className="font-medium text-text-primary mt-0.5 m-0">{categoryLabels[project.category as ProjectCategory]}</p>
                </div>
              </div>

              {project.client && (
                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-surface-elevated rounded-sm border border-border-subtle">
                    <User className="w-5 h-5 text-brand-moss" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm mb-0 text-text-muted">Cliente</p>
                    {mostrarClientesYFinanzas ? (
                      <Link
                        href={`/admin/clientes/${project.client.id}`}
                        className="font-medium text-brand-moss hover:underline mt-0.5 block"
                      >
                        {project.client.name}
                      </Link>
                    ) : (
                      <p className="font-medium text-text-primary mt-0.5">
                        {project.client.name}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-surface-elevated rounded-sm border border-border-subtle">
                  <Calendar className="w-5 h-5 text-brand-moss" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm mb-0 text-text-muted">Creado</p>
                  <p className="font-medium text-text-primary mt-0.5 m-0">{formatDate(project.createdAt)}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-surface-elevated rounded-sm border border-border-subtle">
                  <Calendar className="w-5 h-5 text-brand-moss" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm mb-0 text-text-muted">Actualizado</p>
                  <p className="font-medium text-text-primary mt-0.5 m-0">{formatDate(project.updatedAt)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Links */}
          {(project.liveUrl || project.demoUrl || project.githubUrl) && (
            <div className="bg-surface rounded-md shadow-card border border-border-subtle">
              <div className="p-5 border-b border-border-subtle">
                <h2 className="text-lg font-display font-semibold text-text-primary m-0">Enlaces</h2>
              </div>
              <div className="p-5 space-y-3">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-3 rounded-sm border border-border-subtle hover:border-brand-moss hover:bg-surface-elevated transition-colors"
                  >
                    <Globe className="w-5 h-5 text-text-muted" aria-hidden="true" />
                    <span className="text-text-secondary font-medium">Sitio en vivo</span>
                    <ExternalLink className="w-4 h-4 text-text-muted ml-auto" aria-hidden="true" />
                  </a>
                )}
                {project.demoUrl && (
                  <a
                    href={project.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-3 rounded-sm border border-border-subtle hover:border-brand-moss hover:bg-surface-elevated transition-colors"
                  >
                    <ExternalLink className="w-5 h-5 text-text-muted" aria-hidden="true" />
                    <span className="text-text-secondary font-medium">Demo</span>
                    <ExternalLink className="w-4 h-4 text-text-muted ml-auto" aria-hidden="true" />
                  </a>
                )}
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-3 rounded-sm border border-border-subtle hover:border-brand-moss hover:bg-surface-elevated transition-colors"
                  >
                    <Github className="w-5 h-5 text-text-muted" aria-hidden="true" />
                    <span className="text-text-secondary font-medium">Repositorio</span>
                    <ExternalLink className="w-4 h-4 text-text-muted ml-auto" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Transactions */}
          {mostrarClientesYFinanzas &&
            Array.isArray(project.transactions) &&
            project.transactions.length > 0 && (
              <div className="bg-surface rounded-md shadow-card border border-border-subtle">
                <div className="p-5 border-b border-border-subtle">
                  <h2 className="text-lg font-display font-semibold text-text-primary m-0">
                    Transacciones
                  </h2>
                </div>
                <div className="divide-y divide-border-subtle">
                  {project.transactions.map(
                    (transaction: import('@/types').TransactionData) => (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between px-5 py-4"
                      >
                        <div>
                          <p className="text-sm font-medium text-text-primary m-0">
                            {transaction.description}
                          </p>
                          <p className="text-xs text-text-muted mt-1 m-0">
                            {formatDate(transaction.date)}
                          </p>
                        </div>
                        <span
                          className={`font-semibold ${transaction.type === 'INCOME' ? 'text-status-success' : 'text-status-error'}`}
                        >
                          {transaction.type === 'INCOME' ? '+' : '-'}
                          {formatCurrency(transaction.amount)}
                        </span>
                      </div>
                    ),
                  )}
                </div>
                <div className="p-4 border-t border-border-subtle">
                  <Link
                    href={`/admin/finanzas?projectId=${project.id}`}
                    className="block text-center text-sm text-brand-moss hover:underline font-medium"
                  >
                    Ver todas las transacciones
                  </Link>
                </div>
              </div>
            )}
        </div>
      </div>
    </section>
  )
}
