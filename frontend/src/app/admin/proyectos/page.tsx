import Link from "next/link";
import Image from "next/image";
import {
  Plus,
  MoreVertical,
  Edit2,
  ExternalLink,
  Eye,
  Folder,
} from "lucide-react";
import { ProjectCategory, ProjectStatus } from "@/lib/db/types";
import DeleteProjectButton from "./DeleteProjectButton";
import { projectService } from "@/services/project.service";
import ProjectsFilters from "./ProjectsFilters";
import { auth } from "@/lib/auth/auth";
import type { Project } from "@/types";
import { EmptyState } from "@/components/admin/EmptyState";
import { getAccessToken } from "@/lib/auth/getAccessToken";
import { ApiError } from "@/services/api";
import { AvisoDeCarga } from "@/components/admin/AvisoDeCarga";
import { puedeEliminarProyectos } from "@/lib/auth/permisos";

type SortableProjectFields =
  | "title"
  | "category"
  | "status"
  | "createdAt"
  | "clientName";

interface SearchParams {
  search?: string;
  category?: ProjectCategory;
  status?: ProjectStatus;
  client?: string;
  from?: string;
  to?: string;
  sort?: SortableProjectFields;
  order?: "asc" | "desc";
  page?: string;
  limit?: string;
}

const statusLabels: Record<ProjectStatus, string> = {
  IN_DEVELOPMENT: "En desarrollo",
  COMPLETED: "Completado",
  MAINTENANCE: "Mantenimiento",
  PAUSED: "Pausado",
};

const categoryLabels: Record<ProjectCategory, string> = {
  ECOMMERCE: "E-commerce",
  LANDING_PAGE: "Landing Page",
  CORPORATIVO: "Corporativo",
  MULTIMEDIA: "Multimedia",
  WEB: "Web",
  SOFTWARE: "Software",
};

const statusColors: Record<ProjectStatus, string> = {
  IN_DEVELOPMENT: "bg-blue-900 text-blue-100",
  COMPLETED: "bg-green-900 text-green-100",
  MAINTENANCE: "bg-yellow-900 text-yellow-100",
  PAUSED: "bg-surface-elevated text-text-primary",
};

const ITEMS_PER_PAGE = 8;

async function ProjectsTable({ searchParams }: { searchParams: SearchParams }) {
  const parsedParams = {
    page: searchParams.page ? Number(searchParams.page) : undefined,
    limit: searchParams.limit ? Number(searchParams.limit) : undefined,
    search: searchParams.search,
    category: searchParams.category,
    status: searchParams.status,
  };

  const session = await auth();
  const token = getAccessToken(session);
  const puedeEliminar = puedeEliminarProyectos(session?.user?.role);

  let projects: Project[] = [];

  try {
    const response = await projectService.getProjects(parsedParams, token);
    projects = "data" in response ? response.data : response;
  } catch (error) {
    console.error("Error fetching projects:", error);
    if (error instanceof ApiError && error.status === 401) {
      return <AvisoDeCarga que="los proyectos" status={401} />;
    }
    return (
      <div
        role="alert"
        aria-live="assertive"
        className="bg-status-error/10 text-status-error p-4 rounded-sm border border-status-error/30"
      >
        No se pudieron cargar los proyectos.
      </div>
    );
  }

  const { from, to, sort, order = "asc" } = searchParams;

  if (from) {
    projects = projects.filter((p) => new Date(p.createdAt) >= new Date(from));
  }

  if (to) {
    projects = projects.filter((p) => new Date(p.createdAt) <= new Date(to));
  }

  if (sort) {
    projects.sort((a, b) => {
      const getValue = (project: Project) => {
        if (sort === "clientName") {
          return project.client?.name ?? "";
        }

        if (sort === "createdAt") {
          return new Date(project.createdAt).getTime();
        }

        return project[sort];
      };

      const valueA = getValue(a);
      const valueB = getValue(b);

      if (valueA === valueB) return 0;

      const comparison = valueA > valueB ? 1 : -1;
      return order === "asc" ? comparison : -comparison;
    });
  }

  const createSortLink = (field: string) => {
    const isActive = searchParams.sort === field;
    const nextOrder = isActive && searchParams.order === "asc" ? "desc" : "asc";

    return {
      query: {
        ...searchParams,
        sort: field,
        order: nextOrder,
      },
    };
  };

  const currentPage = Number(searchParams.page ?? 1);
  const totalItems = projects.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);

  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const end = start + ITEMS_PER_PAGE;

  const paginatedProjects = projects.slice(start, end);

  if (paginatedProjects.length === 0) {
    return (
      <EmptyState
        icon={Folder}
        title="No hay proyectos"
        description={
          searchParams.search || searchParams.category || searchParams.status
            ? "No se encontraron proyectos con los filtros aplicados"
            : "Comienza creando tu primer proyecto"
        }
        action={{
          label: "Crear proyecto",
          href: "/admin/proyectos/nuevo",
          icon: Plus,
        }}
      />
    );
  }

  return (
    <div className="bg-surface rounded-md shadow-card border border-border-subtle">
      <div className="overflow-x-auto">
        <table
          className="w-full hidden md:table"
          aria-describedby="projects-table-description"
        >
          <caption className="sr-only">
            Lista de proyectos con opciones de ordenamiento y acciones
          </caption>
          <thead className="border-b border-border-subtle text-left">
            <tr className="border-b border-border-subtle bg-surface-elevated">
              <th
                className="flex-1 px-6 py-4 font-semibold text-text-secondary text-[1.2rem]"
                scope="col"
                aria-sort={
                  searchParams.sort === "title"
                    ? searchParams.order === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                <Link
                  href={createSortLink("title")}
                  className="text-text-secondary hover:text-text-primary"
                >
                  Proyecto
                </Link>
              </th>
              <th
                className="px-6 py-4 font-semibold text-text-secondary text-[1.2rem]"
                scope="col"
                aria-sort={
                  searchParams.sort === "clientName"
                    ? searchParams.order === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                <Link
                  href={createSortLink("clientName")}
                  className="text-text-secondary hover:text-text-primary"
                >
                  Cliente
                </Link>
              </th>
              <th
                className="px-6 py-4 font-semibold text-text-secondary text-[1.2rem] md:hidden lg:table-cell"
                scope="col"
                aria-sort={
                  searchParams.sort === "category"
                    ? searchParams.order === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                <Link
                  href={createSortLink("category")}
                  className="text-text-secondary hover:text-text-primary"
                >
                  Categoría
                </Link>
              </th>
              <th
                className="px-6 py-4 font-semibold text-text-secondary text-[1.2rem]"
                scope="col"
                aria-sort={
                  searchParams.sort === "status"
                    ? searchParams.order === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                <Link
                  href={createSortLink("status")}
                  className="text-text-secondary hover:text-text-primary"
                >
                  Estado
                </Link>
              </th>
              <th className="text-center px-6 py-4 font-bold text-text-secondary text-[1.2rem]">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {paginatedProjects.map((project) => (
              <tr
                key={project.id}
                className="hover:bg-surface-hover/50 transition-colors border-border-subtle flex flex-wrap sm:table-row"
              >
                <td className="px-2.5 md:px-3 lg:px-6 py-8 w-full sm:w-auto lg:w-fit">
                  <div className="flex items-center gap-3 w-fit">
                    <div className="w-12 h-12 bg-surface-elevated border border-border-subtle rounded-sm overflow-hidden flex-shrink-0">
                      {project.images && project.images[0] ? (
                        <Image
                          src={project.images[0].url}
                          alt={project.title}
                          width={48}
                          height={48}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Folder className="w-6 h-6 text-text-muted" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col">
                      <p className="font-bold text-text-primary mb-0 w-full md:w-40 lg:w-full">
                        {project.title}
                      </p>
                      <p className="text-sm text-text-muted truncate max-w-xs mb-0 w-full md:w-40 lg:w-full">
                        {project.shortDesc ?? ""}...
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-2.5 md:px-3 lg:px-6 py-1 md:py-4 w-full lg:w-fit">
                  <span className="text-text-secondary w-fit">
                    {project.client?.name}
                  </span>
                </td>
                <td className="px-2.5 md:px-3 lg:px-6 py-1 md:py-4 w-full lg:w-fit">
                  <span className="text-text-muted w-fit">
                    {categoryLabels[project.category]}
                  </span>
                </td>
                <td className="px-2.5 md:px-3 lg:px-6 py-1 md:py-4 w-full lg:w-fit">
                  <span
                    className={`inline-flex justify-center items-center gap-2 px-2.5 py-1 text-xs font-medium rounded-full ${statusColors[project.status]}`}
                  >
                    <div
                      className={`w-2 h-2 rounded-full ${statusColors[project.status].includes("bg-green") ? "bg-green-500" : statusColors[project.status].includes("bg-yellow") ? "bg-yellow-500" : "bg-blue-500"}`}
                    ></div>
                    {statusLabels[project.status]}
                  </span>
                </td>
                <td className="px-2.5 md:px-3 lg:px-6 py-4 w-full lg:w-fit">
                  <div className="hidden xl:flex items-center justify-center lg:justify-end gap-2 w-full">
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-text-secondary hover:text-brand-moss hover:bg-surface-elevated rounded-sm transition-colors"
                        title="Ver sitio"
                      >
                        <ExternalLink
                          className="w-4 h-4"
                          aria-label="Ver sitio del proyecto"
                        />
                      </a>
                    )}
                    <Link
                      href={`/admin/proyectos/${project.id}`}
                      className="p-2 text-text-secondary hover:text-status-info hover:bg-surface-elevated rounded-sm transition-colors"
                      title="Ver detalles"
                    >
                      <Eye
                        className="w-4 h-4"
                        aria-label="Ver detalles del proyecto"
                      />
                    </Link>
                    <Link
                      href={`/admin/proyectos/${project.id}/editar`}
                      className="p-2 text-text-secondary hover:text-status-warning hover:bg-surface-elevated rounded-sm transition-colors"
                      title="Editar"
                    >
                      <Edit2 className="w-4 h-4" aria-label="Editar proyecto" />
                    </Link>

                    {puedeEliminar && (
                      <DeleteProjectButton
                        projectId={project.id}
                        projectTitle={project.title}
                        styles="hover:bg-status-error/10 text-text-secondary"
                      />
                    )}
                  </div>
                  <details className="relative xl:hidden flex items-center justify-center">
                    <summary
                      className="list-none cursor-pointer p-2"
                      aria-label={`Abrir acciones para ${project.title}`}
                    >
                      <MoreVertical className="w-6 h-6 text-text-secondary" />
                    </summary>

                    <div className="absolute right-0 gap-2 p-2 w-40 text-left bg-surface-elevated shadow-elevated rounded-sm border border-border-default flex flex-col z-10 mt-4">
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 flex items-center gap-2 hover:bg-surface-hover text-text-secondary hover:text-text-primary rounded-sm transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" />
                          Ver sitio
                        </a>
                      )}

                      <Link
                        href={`/admin/proyectos/${project.id}`}
                        className="p-2 flex items-center gap-2 hover:bg-surface-hover text-text-secondary hover:text-text-primary rounded-sm transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        Ver detalles
                      </Link>

                      <Link
                        href={`/admin/proyectos/${project.id}/editar`}
                        className="p-2 flex items-center gap-2 hover:bg-surface-hover text-text-secondary hover:text-text-primary rounded-sm transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                        Editar
                      </Link>

                      {puedeEliminar && (
                        <DeleteProjectButton
                          projectId={project.id}
                          projectTitle={project.title}
                          text="Eliminar"
                          styles="text-brand-moss text-base hover:bg-brand-moss/10 w-full justify-start"
                        />
                      )}
                    </div>
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Mobile cards */}
        <div className="flex flex-col gap-5 md:hidden p-4 space-y-4">
          {paginatedProjects.map((project) => (
            <div
              key={project.id}
              className="bg-surface-elevated rounded-md py-4 px-3 pt-8 border border-border-subtle"
            >
              <div className="flex gap-3 mb-0">
                <div className="w-12 h-12 rounded-sm mt-0 overflow-hidden flex-shrink-0 bg-surface border border-border-subtle">
                  {project.images && project.images[0] ? (
                    <Image
                      src={project.images[0].url}
                      alt={project.title}
                      width={48}
                      height={48}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Folder className="w-6 h-6 text-text-muted" />
                    </div>
                  )}
                </div>
                <div className="flex-1 flex">
                  <div className="min-w-0 w-full">
                    <h3 className="font-medium text-text-primary m-0 mt-0 mb-2 flex-1 w-full">
                      {project.title}
                    </h3>
                    <p className="text-sm text-text-secondary">
                      {project.client?.name}
                    </p>
                    <p className="text-sm text-text-muted">
                      {project.shortDesc ?? ""}
                    </p>
                    <span
                      className={`inline-flex justify-center items-center gap-2 px-2.5 py-1 text-xs font-medium rounded-sm ${statusColors[project.status]}`}
                    >
                      <div
                        className={`w-2 h-2 rounded-full ${statusColors[project.status].includes("bg-green") ? "bg-green-500" : statusColors[project.status].includes("bg-yellow") ? "bg-yellow-500" : "bg-blue-500"}`}
                      ></div>
                      {statusLabels[project.status]}
                    </span>
                  </div>
                  <div className="flex flex-col items-center mt-0 gap-2">
                    <details className="relative">
                      <summary
                        className="list-none cursor-pointer p-2"
                        aria-label={`Abrir acciones para ${project.title}`}
                      >
                        <MoreVertical className="w-6 h-6 text-text-secondary" />
                      </summary>

                      <div className="absolute right-0 gap-2 p-2 w-40 text-left bg-surface-elevated border-border-default shadow-elevated rounded-sm border flex flex-col z-10">
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 flex items-center gap-2 hover:bg-surface-hover text-text-secondary hover:text-text-primary rounded-sm"
                          >
                            <ExternalLink className="w-4 h-4" />
                            Ver sitio
                          </a>
                        )}

                        <Link
                          href={`/admin/proyectos/${project.id}`}
                          className="p-2 flex items-center gap-2 hover:bg-surface-hover text-text-secondary hover:text-text-primary rounded-sm"
                        >
                          <Eye className="w-4 h-4" />
                          Ver detalles
                        </Link>

                        <Link
                          href={`/admin/proyectos/${project.id}/editar`}
                          className="p-2 flex items-center gap-2 hover:bg-surface-hover text-text-secondary hover:text-text-primary rounded-sm"
                        >
                          <Edit2 className="w-4 h-4" />
                          Editar
                        </Link>

                        {puedeEliminar && (
                          <DeleteProjectButton
                            projectId={project.id}
                            projectTitle={project.title}
                            text="Eliminar"
                            styles="text-brand-moss text-base px-2 py-2 w-full justify-start hover:bg-brand-moss/10"
                          />
                        )}
                      </div>
                    </details>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        <div className="w-full flex items-center justify-center px-6 py-4 border-t border-border-subtle">
          <div className="flex items-center gap-2">
            {currentPage > 1 && (
              <Link
                href={{
                  query: { ...searchParams, page: currentPage - 1 },
                }}
                className="px-3 py-1.5 text-sm rounded-sm text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors"
                aria-label="Página anterior"
              >
                Anterior
              </Link>
            )}

            {Array.from({ length: totalPages }).map((_, index) => {
              const pageNumber = index + 1;

              return (
                <Link
                  key={pageNumber}
                  href={{
                    query: { ...searchParams, page: pageNumber },
                  }}
                  className={`px-3 py-1.5 text-sm rounded-sm transition-colors ${
                    pageNumber === currentPage
                      ? "bg-brand-moss text-text-inverse font-bold"
                      : "bg-surface-elevated text-text-secondary hover:text-brand-moss"
                  }`}
                  aria-current={pageNumber === currentPage ? "page" : undefined}
                >
                  {pageNumber}
                </Link>
              );
            })}

            {currentPage < totalPages && (
              <Link
                href={{
                  query: { ...searchParams, page: currentPage + 1 },
                }}
                className="px-3 py-1.5 text-sm rounded-sm text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors"
                aria-label="Página siguiente"
              >
                Siguiente
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  return (
    <section className="p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-4xl font-display font-bold text-text-primary">
            Proyectos
          </h1>
          <p className="text-text-secondary mt-1">
            Gestiona todos los proyectos de Folkode
          </p>
        </div>
        <Link
          href="/admin/proyectos/nuevo"
          className="btn btn-primary text-sm inline-flex items-center gap-2 mb-5 lg:mb-2"
        >
          <Plus className="w-5 h-5" />
          Nuevo Proyecto
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-surface rounded-md shadow-card border border-border-subtle p-4 mb-6 flex flex-col md:flex-row flex-wrap gap-5 2xl:gap-20">
        <ProjectsFilters />
      </div>

      <ProjectsTable searchParams={params} />
    </section>
  );
}
