import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  puedeEliminarProyectos,
  puedeVerClientesYFinanzas,
} from "@/lib/auth/permisos";
import {
  ArrowLeft,
  Edit2,
  ExternalLink,
  Github,
  Calendar,
  User,
  Folder,
  Globe,
} from "lucide-react";
import { ProjectStatus, ProjectCategory } from "@/lib/db/types";
import { auth } from "@/lib/auth/auth";
import { getAccessToken } from "@/lib/auth/getAccessToken";
import { projectService } from "@/services/project.service";
import { ApiError } from "@/services/api";
import { AvisoDeCarga } from "@/components/admin/AvisoDeCarga";
import DeleteProjectButton from "../DeleteProjectButton";

interface PageProps {
  params: Promise<{ id: string }>;
}

const statusLabels: Record<ProjectStatus, string> = {
  [ProjectStatus.IN_DEVELOPMENT]: "En desarrollo",
  [ProjectStatus.COMPLETED]: "Completado",
  [ProjectStatus.MAINTENANCE]: "Mantenimiento",
  [ProjectStatus.PAUSED]: "Pausado",
};

const categoryLabels: Record<ProjectCategory, string> = {
  [ProjectCategory.ECOMMERCE]: "E-commerce",
  [ProjectCategory.LANDING_PAGE]: "Landing Page",
  [ProjectCategory.CORPORATIVO]: "Corporativo",
  [ProjectCategory.MULTIMEDIA]: "Multimedia",
  [ProjectCategory.WEB]: "Web",
  [ProjectCategory.SOFTWARE]: "Software",
};

const statusColors: Record<ProjectStatus, string> = {
  [ProjectStatus.IN_DEVELOPMENT]: "bg-blue-100 text-blue-700",
  [ProjectStatus.COMPLETED]: "bg-green-100 text-green-700",
  [ProjectStatus.MAINTENANCE]: "bg-yellow-100 text-yellow-700",
  [ProjectStatus.PAUSED]: "bg-gray-100 text-gray-700",
};

export default async function ProjectDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await auth();
  const token = getAccessToken(session);
  const role = session?.user?.role;
  const mostrarClientesYFinanzas = puedeVerClientesYFinanzas(role);
  const puedeEliminar = puedeEliminarProyectos(role);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let project: any = null;
  try {
    project = await projectService.getProject(id, token);
  } catch (error) {
    console.error("Error fetching project:", error);
    if (error instanceof ApiError && error.status === 401) {
      return <AvisoDeCarga que="el proyecto" status={401} />;
    }
  }

  if (!project) {
    notFound();
  }

  const technologies: string[] = project.technologies ?? [];

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("es-AR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(date));
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <section className="p-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-4 mb-6">
          <Link
            href="/admin/proyectos"
            className="p-2 text-gray-300 hover:text-white hover:bg-[#0d1421] rounded-lg transition-colors inline-flex items-center border mb-0 gap-2 font-medium"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-7xl font-bold text-white">{project.title}</h1>
              <span
                className={`px-2.5 py-1 text-xs font-medium rounded-full flex justify-center items-center ${statusColors[project.status as ProjectStatus]}`}
              >
                {statusLabels[project.status as ProjectStatus]}
              </span>
              {project.featured && (
                <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-amber-100 text-amber-700">
                  ⭐ Destacado
                </span>
              )}
            </div>
            <p className="text-gray-300 mt-1">
              {project.shortDesc || project.description.substring(0, 100)}...
            </p>
          </div>
        </div>
        <div className="flex gap-2 ml-auto sm:ml-0">
          <Link
            href={`/admin/proyectos/${project.id}/editar`}
            className="inline-flex items-center border gap-2 px-4 py-2 text-gray-300 bg-[#0d1421] rounded-lg hover:bg-[#1a202c] transition-colors font-medium"
          >
            <Edit2 className="w-4 h-4" />
            Editar
          </Link>
          {puedeEliminar && (
            <DeleteProjectButton
              projectId={project.id}
              projectTitle={project.title}
              redirectTo="/admin/proyectos"
              styles="px-4 border border-gray-700"
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Images Gallery */}
          {project.images.length > 0 && (
            <div className="bg-[#0d1421] rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="aspect-video relative">
                <Image
                  src={project.images[0].url}
                  alt={project.images[0].alt || project.title}
                  fill
                  className="object-cover"
                />
              </div>
              {project.images.length > 1 && (
                <div className="p-5 border-t border-gray-100">
                  <p className="text-sm font-medium text-gray-300 mb-3">
                    Más imágenes
                  </p>
                  <div className="grid grid-cols-4 gap-3">
                    {project.images
                      .slice(1)
                      .map(
                        (
                          image: { id: string; url: string; alt?: string },
                          index: number,
                        ) => (
                          <div
                            key={image.id}
                            className="aspect-video rounded-lg overflow-hidden border border-gray-200 relative"
                          >
                            <Image
                              src={image.url}
                              alt={
                                image.alt || `${project.title} - ${index + 2}`
                              }
                              fill
                              className="object-cover hover:scale-105 transition-transform"
                            />
                          </div>
                        ),
                      )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <div className="bg-[#0d1421] rounded-xl shadow-sm border border-gray-700">
            <div className="px-6 py-5 border-b border-gray-700">
              <h2 className="text-lg font-semibold text-white">Descripción</h2>
            </div>
            <div className="px-6 py-5">
              <p className="text-gray-300 whitespace-pre-wrap leading-relaxed">
                {project.description}
              </p>
            </div>
          </div>

          {/* Technologies */}
          {technologies.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="px-6 py-5 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900">
                  Tecnologías
                </h2>
              </div>
              <div className="px-6 py-5">
                <div className="flex flex-wrap gap-2">
                  {technologies.map((tech: string) => (
                    <span
                      key={tech}
                      className="px-4 py-2 bg-gray-100 text-gray-800 rounded-full text-sm font-medium"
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
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="px-6 py-5 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900">
                  Secciones del proyecto
                </h2>
              </div>
              <div className="p-6 space-y-6">
                {project.sections.map(
                  (
                    section: {
                      key?: string;
                      title: string;
                      description: string;
                      images?: string[];
                    },
                    idx: number,
                  ) => {
                    const parsedImages = section.images ?? [];
                    return (
                      <div
                        key={section.key || idx}
                        className="border border-gray-200 rounded-lg p-5"
                      >
                        <h3 className="font-medium text-gray-900">
                          {section.title}
                        </h3>
                        <p className="text-gray-700 mt-2 whitespace-pre-wrap leading-relaxed">
                          {section.description}
                        </p>

                        {/* Section Images Gallery */}
                        {parsedImages.length > 0 && (
                          <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-3">
                            {parsedImages.map(
                              (imgUrl: string, imgIdx: number) => (
                                <div
                                  key={imgIdx}
                                  className="aspect-video rounded-lg overflow-hidden border border-gray-200 relative"
                                >
                                  <Image
                                    src={imgUrl}
                                    alt={`${section.title} imagen ${imgIdx + 1}`}
                                    fill
                                    className="object-cover"
                                  />
                                </div>
                              ),
                            )}
                          </div>
                        )}
                      </div>
                    );
                  },
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Project Info */}
          <div className="bg-[#0d1421] rounded-xl shadow-sm border border-gray-700">
            <div className="p-5 border-b border-gray-700">
              <h2 className="text-lg font-semibold text-white">Información</h2>
            </div>
            <div className="p-5 space-y-8">
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-surface rounded-sm border border-border-subtle">
                  <Folder className="w-5 h-5 text-brand-moss" />
                </div>
                <div>
                  <p className="text-sm mb-0 text-text-muted">Categoría</p>
                  <p className="font-medium text-text-primary mt-0.5">
                    {categoryLabels[project.category as ProjectCategory]}
                  </p>
                </div>
              </div>

              {project.client && (
                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-surface rounded-sm border border-border-subtle">
                    <User className="w-5 h-5 text-brand-moss" />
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
                <div className="p-2.5 bg-surface rounded-sm border border-border-subtle">
                  <Calendar className="w-5 h-5 text-brand-moss" />
                </div>
                <div>
                  <p className="text-sm mb-0 text-text-muted">Creado</p>
                  <p className="font-medium text-text-primary mt-0.5">
                    {formatDate(project.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-surface rounded-sm border border-border-subtle">
                  <Calendar className="w-5 h-5 text-brand-moss" />
                </div>
                <div>
                  <p className="text-sm mb-0 text-text-muted">Actualizado</p>
                  <p className="font-medium text-text-primary mt-0.5">
                    {formatDate(project.updatedAt)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Links */}
          {(project.liveUrl || project.demoUrl || project.githubUrl) && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-5 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900">Enlaces</h2>
              </div>
              <div className="p-5 space-y-3">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg border border-gray-200 hover:border-brand-moss hover:bg-brand-moss/5 transition-colors"
                  >
                    <Globe className="w-5 h-5 text-gray-600" />
                    <span className="text-gray-700 font-medium">
                      Sitio en vivo
                    </span>
                    <ExternalLink className="w-4 h-4 text-gray-500 ml-auto" />
                  </a>
                )}
                {project.demoUrl && (
                  <a
                    href={project.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg border border-gray-200 hover:border-brand-moss hover:bg-brand-moss/5 transition-colors"
                  >
                    <ExternalLink className="w-5 h-5 text-gray-600" />
                    <span className="text-gray-700 font-medium">Demo</span>
                    <ExternalLink className="w-4 h-4 text-gray-500 ml-auto" />
                  </a>
                )}
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg border border-gray-200 hover:border-brand-moss hover:bg-brand-moss/5 transition-colors"
                  >
                    <Github className="w-5 h-5 text-gray-600" />
                    <span className="text-gray-700 font-medium">
                      Repositorio
                    </span>
                    <ExternalLink className="w-4 h-4 text-gray-500 ml-auto" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Transactions */}
          {mostrarClientesYFinanzas &&
            Array.isArray(project.transactions) &&
            project.transactions.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                <div className="p-5 border-b border-gray-100">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Transacciones
                  </h2>
                </div>
                <div className="divide-y divide-gray-100">
                  {project.transactions.map(
                    (transaction: import("@/types").TransactionData) => (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between px-5 py-4"
                      >
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {transaction.description}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {formatDate(transaction.date)}
                          </p>
                        </div>
                        <span
                          className={`font-semibold ${
                            transaction.type === "INCOME"
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {transaction.type === "INCOME" ? "+" : "-"}
                          {formatCurrency(transaction.amount)}
                        </span>
                      </div>
                    ),
                  )}
                </div>
                <div className="p-4 border-t border-gray-100">
                  <Link
                    href={`/admin/finanzas?projectId=${project.id}`}
                    className="block text-center text-sm text-gray-700 hover:underline"
                  >
                    Ver todas las transacciones
                  </Link>
                </div>
              </div>
            )}
        </div>
      </div>
    </section>
  );
}
