"use client";

import { useState, useEffect, use, useRef } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/admin/Toast";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Loader2,
  Plus,
  X,
  Image as ImageIcon,
  AlignLeft,
} from "lucide-react";
import { ProjectCategory, ProjectStatus } from "@/lib/db/types";
import { useSession } from "next-auth/react";
import { clientService } from "@/services/client.service";
import { projectService } from "@/services/project.service";
import { ApiErrorDetail } from "@/services/api";
import { extractFormErrors } from "@/lib/form-errors";
import { FieldError, FormErrorAlert } from "@/components/admin/FormErrors";
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { ApiError } from '@/services/api'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'

interface Client {
  id: string;
  name: string;
}

interface ProjectImage {
  id?: string;
  url: string;
  alt?: string;
  order: number;
}

interface Project {
  id: string;
  title: string;
  slug: string;
  description: string;
  shortDesc?: string | null;
  category: ProjectCategory;
  status: ProjectStatus;
  featured: boolean;
  demoUrl: string | null;
  liveUrl: string | null;
  githubUrl: string | null;
  clientId: string | null;
  technologies: string[];
  images: ProjectImage[];
  sections?: {
    id?: string;
    title: string;
    description: string;
    key?: string;
    images?: string[];
    order?: number;
  }[];
}

const categoryOptions: { value: ProjectCategory; label: string }[] = [
  { value: ProjectCategory.ECOMMERCE, label: "E-commerce" },
  { value: ProjectCategory.LANDING_PAGE, label: "Landing Page" },
  { value: ProjectCategory.CORPORATIVO, label: "Corporativo" },
  { value: ProjectCategory.MULTIMEDIA, label: "Multimedia" },
  { value: ProjectCategory.WEB, label: "Web" },
  { value: ProjectCategory.SOFTWARE, label: "Software" },
];

const statusOptions: { value: ProjectStatus; label: string }[] = [
  { value: ProjectStatus.IN_DEVELOPMENT, label: "En desarrollo" },
  { value: ProjectStatus.COMPLETED, label: "Completado" },
  { value: ProjectStatus.MAINTENANCE, label: "Mantenimiento" },
  { value: ProjectStatus.PAUSED, label: "Pausado" },
];

const commonTechnologies = [
  "React",
  "Next.js",
  "Vue.js",
  "Angular",
  "TypeScript",
  "JavaScript",
  "Node.js",
  "Express",
  "NestJS",
  "Python",
  "Django",
  "FastAPI",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Prisma",
  "Tailwind CSS",
  "Sass",
  "Bootstrap",
  "Material UI",
  "Docker",
  "AWS",
  "Vercel",
  "Netlify",
  "Firebase",
];

export default function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { success } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  // Solo un 404 es «no existe»; cualquier otra falla de carga se avisa como error.
  const [falla, setFalla] = useState<{ status?: number } | null>(null)
  const [clients, setClients] = useState<Client[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [technologies, setTechnologies] = useState<string[]>([]);
  const [newTech, setNewTech] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([""]);
  const [sections, setSections] = useState<
    { title: string; description: string; images: string[] }[]
  >([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitDetails, setSubmitDetails] = useState<ApiErrorDetail[]>([]);
  const submitErrorRef = useRef<HTMLDivElement | null>(null);

  const { data: session } = useSession();
  const token = getAccessToken(session);
  const esEditor = session?.user?.role === "EDITOR";

  const clearFieldError = (field: string) => {
    setErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Atributos de accesibilidad para el input del campo `name`.
  const fieldProps = (name: string) => ({
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  useEffect(() => {
    if (!token) return;
    Promise.all([
      esEditor ? Promise.resolve([]) : clientService.getClients(token),
      projectService.getProject(id, token),
    ])
      .then(([clientsData, projectData]) => {
        if (Array.isArray(clientsData)) setClients(clientsData);
        setProject(projectData as unknown as Project);

        setTechnologies(projectData.technologies || []);

        setImageUrls(
          projectData.images?.map((img: { url: string }) => img.url) || [""],
        );

        if (projectData.sections && projectData.sections.length > 0) {
          setSections(
            projectData.sections.map(
              (sec: {
                title: string;
                description: string;
                images?: string[] | null;
              }) => ({
                title: sec.title,
                description: sec.description,
                images: sec.images ?? [],
              }),
            ),
          );
        } else {
          // Estado vacío por defecto si no hay
          setSections([{ title: "", description: "", images: [""] }]);
        }
        setIsFetching(false);
      })
      .catch((error) => {
        console.error("Error fetching data:", error);
        const status = error instanceof ApiError ? error.status : undefined
        if (status !== 404) setFalla({ status })
        setIsFetching(false);
      });
  }, [id, token, esEditor]);

  // --- Manejo de Secciones ---
  const addSection = () => {
    setSections([...sections, { title: "", description: "", images: [""] }]);
  };

  const removeSection = (index: number) => {
    setSections(sections.filter((_, i) => i !== index));
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith("sections.")) delete next[k];
      });
      return next;
    });
  };

  const updateSection = (
    index: number,
    field: "title" | "description",
    value: string,
  ) => {
    const newSections = [...sections];
    newSections[index][field] = value;
    setSections(newSections);
    clearFieldError(`sections.${index}.${field}`);
  };

  const addSectionImage = (sectionIndex: number) => {
    const newSections = [...sections];
    newSections[sectionIndex].images.push("");
    setSections(newSections);
  };

  const removeSectionImage = (sectionIndex: number, imageIndex: number) => {
    const newSections = [...sections];
    newSections[sectionIndex].images.splice(imageIndex, 1);
    setSections(newSections);
  };

  const updateSectionImage = (
    sectionIndex: number,
    imageIndex: number,
    value: string,
  ) => {
    const newSections = [...sections];
    newSections[sectionIndex].images[imageIndex] = value;
    setSections(newSections);
  };

  const addTechnology = (tech: string) => {
    if (tech && !technologies.includes(tech)) {
      setTechnologies([...technologies, tech]);
      clearFieldError("technologies");
    }
    setNewTech("");
  };

  const removeTechnology = (tech: string) => {
    setTechnologies(technologies.filter((t) => t !== tech));
    clearFieldError("technologies");
  };

  const addImageUrl = () => {
    setImageUrls([...imageUrls, ""]);
  };

  const updateImageUrl = (index: number, value: string) => {
    const newUrls = [...imageUrls];
    newUrls[index] = value;
    setImageUrls(newUrls);
    clearFieldError(`images.${index}.url`);
  };

  const removeImageUrl = (index: number) => {
    setImageUrls(imageUrls.filter((_, i) => i !== index));
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith("images.")) delete next[k];
      });
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitDetails([]);
    setErrors({});
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);

    const data = {
      title: formData.get("title") as string,
      slug: formData.get("slug") as string,
      description: formData.get("description") as string,
      shortDesc: (formData.get("shortDesc") as string) || null,
      category: formData.get("category") as ProjectCategory,
      status: formData.get("status") as ProjectStatus,
      featured: formData.get("featured") === "on",
      demoUrl: (formData.get("demoUrl") as string) || null,
      liveUrl: (formData.get("liveUrl") as string) || null,
      githubUrl: (formData.get("githubUrl") as string) || null,
      ...(esEditor
        ? {}
        : { clientId: (formData.get("clientId") as string) || null }),
      technologies,
      images: imageUrls
        .filter((url) => url.trim() !== "")
        .map((url, index) => ({
          url,
          alt: formData.get("title") as string,
          order: index,
        })),
      sections: sections
        .filter((sec) => sec.title.trim() !== "")
        .map((sec, index) => ({
          title: sec.title,
          description: sec.description,
          order: index,
          images: sec.images.filter((img) => img.trim() !== ""),
        })),
    };

    try {
      await projectService.updateProject(
        id,
        data as unknown as Parameters<typeof projectService.updateProject>[1],
        token,
      );

      success("Proyecto actualizado correctamente");
      router.push(`/admin/proyectos/${id}`);
      router.refresh();
    } catch (error) {
      console.error("Error updating project:", error);
      const parsed = extractFormErrors(
        error,
        "Error al actualizar el proyecto",
      );
      setSubmitError(parsed.message);
      setSubmitDetails(parsed.details);
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setErrors(parsed.fieldErrors);
      }
      setTimeout(() => {
        submitErrorRef.current?.focus();
      }, 0);
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-moss" aria-hidden="true" />
      </div>
    );
  }

  if (falla && !project) {
    return <AvisoDeCarga que="los datos del proyecto" status={falla.status} />
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <p className="text-text-muted">Proyecto no encontrado</p>
        <Link
          href="/admin/proyectos"
          className="text-brand-moss hover:underline mt-2 inline-block font-medium"
        >
          Volver a proyectos
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link
          href={`/admin/proyectos/${id}`}
          className="p-2 text-text-secondary hover:text-text-primary hover:bg-surface-elevated rounded-sm border border-border-subtle transition-colors"
          aria-label="Volver al detalle del proyecto"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </Link>
        <div>
          <h1 className="text-2xl font-display font-bold text-text-primary m-0">Editar Proyecto</h1>
          <p className="text-text-secondary mt-1 m-0">{project.title}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <FormErrorAlert
          ref={submitErrorRef}
          message={submitError}
          details={submitDetails}
        />

        {/* Basic Info */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">
            Información básica
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label
                htmlFor="title"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                Título del proyecto *
              </label>
              <input
                type="text"
                id="title"
                name="title"
                {...fieldProps("title")}
                required
                defaultValue={project.title}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              />
              <FieldError name="title" errors={errors} />
            </div>
            <div>
              <label
                htmlFor="slug"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                Slug (URL) *
              </label>
              <input
                type="text"
                id="slug"
                name="slug"
                {...fieldProps("slug")}
                required
                defaultValue={project.slug}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              />
              <FieldError name="slug" errors={errors} />
            </div>
            <div className="md:col-span-2">
              <label
                htmlFor="shortDesc"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                Descripción corta
              </label>
              <input
                type="text"
                id="shortDesc"
                name="shortDesc"
                {...fieldProps("shortDesc")}
                maxLength={160}
                defaultValue={project.shortDesc || ""}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              />
              <FieldError name="shortDesc" errors={errors} />
            </div>
            <div className="md:col-span-2">
              <label
                htmlFor="description"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                Descripción completa *
              </label>
              <textarea
                id="description"
                name="description"
                {...fieldProps("description")}
                required
                rows={4}
                defaultValue={project.description}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors resize-none"
              />
              <FieldError name="description" errors={errors} />
            </div>
          </div>
        </div>

        {/* Category & Status */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">
            Clasificación
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label
                htmlFor="category"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                Categoría *
              </label>
              <select
                id="category"
                name="category"
                {...fieldProps("category")}
                required
                defaultValue={project.category}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              >
                {categoryOptions.map((option) => (
                  <option key={option.value} value={option.value} className="bg-surface-elevated text-text-primary">
                    {option.label}
                  </option>
                ))}
              </select>
              <FieldError name="category" errors={errors} />
            </div>
            <div>
              <label
                htmlFor="status"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                Estado *
              </label>
              <select
                id="status"
                name="status"
                {...fieldProps("status")}
                required
                defaultValue={project.status}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value} className="bg-surface-elevated text-text-primary">
                    {option.label}
                  </option>
                ))}
              </select>
              <FieldError name="status" errors={errors} />
            </div>
            {!esEditor && (
              <div>
                <label
                  htmlFor="clientId"
                  className="block text-sm font-medium text-text-secondary mb-2"
                >
                  Cliente
                </label>
                <select
                  id="clientId"
                  name="clientId"
                  {...fieldProps("clientId")}
                  defaultValue={project.clientId || ""}
                  className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                >
                  <option
                    value=""
                    className="bg-surface-elevated text-text-primary"
                  >
                    Sin cliente asignado
                  </option>
                  {clients.map((client) => (
                    <option
                      key={client.id}
                      value={client.id}
                      className="bg-surface-elevated text-text-primary"
                    >
                      {client.name}
                    </option>
                  ))}
                </select>
                <FieldError name="clientId" errors={errors} />
              </div>
            )}
            <div className="flex items-center">
              <input
                type="checkbox"
                id="featured"
                name="featured"
                defaultChecked={project.featured}
                className="w-4 h-4 accent-brand-moss rounded-sm border-border-default focus:ring-brand-moss"
              />
              <label
                htmlFor="featured"
                className="ml-2 text-sm font-medium text-text-secondary"
              >
                Proyecto destacado
              </label>
            </div>
          </div>
        </div>

        {/* URLs */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">Enlaces</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label
                htmlFor="liveUrl"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                URL del sitio
              </label>
              <input
                type="url"
                id="liveUrl"
                name="liveUrl"
                {...fieldProps("liveUrl")}
                defaultValue={project.liveUrl || ""}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              />
              <FieldError name="liveUrl" errors={errors} />
            </div>
            <div>
              <label
                htmlFor="demoUrl"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                URL de demo
              </label>
              <input
                type="url"
                id="demoUrl"
                name="demoUrl"
                {...fieldProps("demoUrl")}
                defaultValue={project.demoUrl || ""}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              />
              <FieldError name="demoUrl" errors={errors} />
            </div>
            <div>
              <label
                htmlFor="githubUrl"
                className="block text-sm font-medium text-text-secondary mb-2"
              >
                URL de GitHub
              </label>
              <input
                type="url"
                id="githubUrl"
                name="githubUrl"
                {...fieldProps("githubUrl")}
                defaultValue={project.githubUrl || ""}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              />
              <FieldError name="githubUrl" errors={errors} />
            </div>
          </div>
        </div>

        {/* Technologies */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">
            Tecnologías
          </h2>

          {technologies.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {technologies.map((tech) => (
                <span
                  key={tech}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-surface-elevated text-text-primary border border-border-subtle rounded-sm text-sm"
                >
                  {tech}
                  <button
                    type="button"
                    onClick={() => removeTechnology(tech)}
                    aria-label={`Quitar tecnología ${tech}`}
                    className="hover:text-status-error transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={newTech}
              onChange={(e) => setNewTech(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTechnology(newTech);
                }
              }}
              className="flex-1 px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              placeholder="Agregar tecnología..."
            />
            <button
              type="button"
              onClick={() => addTechnology(newTech)}
              aria-label="Agregar tecnología escrita"
              className="px-4 py-2.5 bg-surface-elevated text-text-primary border border-border-subtle rounded-sm hover:bg-surface-hover transition-colors cursor-pointer"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <FieldError name="technologies" errors={errors} />

          <div className="flex flex-wrap gap-2">
            {commonTechnologies
              .filter((t) => !technologies.includes(t))
              .map((tech) => (
                <button
                  key={tech}
                  type="button"
                  onClick={() => addTechnology(tech)}
                  className="px-3 py-1.5 bg-surface-elevated text-text-secondary border border-border-subtle rounded-sm text-sm hover:bg-surface-hover hover:text-text-primary transition-colors cursor-pointer"
                >
                  + {tech}
                </button>
              ))}
          </div>
        </div>

        {/* Images */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">Imágenes</h2>
          <div className="space-y-3">
            {imageUrls.map((url, index) => (
              <div key={index} className="flex gap-2">
                <div className="flex-1 relative">
                  <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden="true" />
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => updateImageUrl(index, e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                    placeholder="https://ejemplo.com/imagen.jpg"
                    aria-label={`URL de imagen ${index + 1}`}
                  />
                </div>
                {imageUrls.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeImageUrl(index)}
                    aria-label={`Eliminar imagen ${index + 1}`}
                    className="p-2.5 text-text-secondary hover:text-status-error hover:bg-status-error/10 rounded-sm transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addImageUrl}
              className="w-full py-2.5 border-2 border-dashed border-border-default text-text-secondary rounded-sm hover:border-brand-moss hover:text-brand-moss transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>Agregar otra imagen</span>
            </button>
          </div>
        </div>

        {/* Sections */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">
            Secciones Detalladas
          </h2>
          <p className="text-sm text-text-muted mb-6">
            Agrega y edita casos de estudio, explicaciones técnicas o
            características específicas de tu proyecto.
          </p>

          <div className="space-y-8">
            {sections.map((section, sIndex) => (
              <div
                key={sIndex}
                className="p-5 border border-border-subtle rounded-sm bg-surface-elevated relative"
              >
                {sections.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSection(sIndex)}
                    aria-label={`Eliminar sección ${sIndex + 1}`}
                    className="absolute top-4 right-4 p-2 text-text-secondary hover:text-status-error hover:bg-status-error/10 rounded-sm transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                )}

                <h3 className="font-medium text-text-primary mb-4 flex items-center gap-2 m-0">
                  <AlignLeft className="w-4 h-4 text-brand-moss" aria-hidden="true" />
                  <span>Sección {sIndex + 1}</span>
                </h3>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label htmlFor={`section-title-${sIndex}`} className="block text-sm font-medium text-text-secondary mb-2">
                      Título de la sección
                    </label>
                    <input
                      id={`section-title-${sIndex}`}
                      type="text"
                      value={section.title}
                      onChange={(e) =>
                        updateSection(sIndex, "title", e.target.value)
                      }
                      className="w-full px-4 py-2 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                      placeholder="Ej. El Desafío Principal"
                    />
                  </div>
                  <div>
                    <label htmlFor={`section-description-${sIndex}`} className="block text-sm font-medium text-text-secondary mb-2">
                      Descripción
                    </label>
                    <textarea
                      id={`section-description-${sIndex}`}
                      rows={3}
                      value={section.description}
                      onChange={(e) =>
                        updateSection(sIndex, "description", e.target.value)
                      }
                      className="w-full px-4 py-2 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors resize-none"
                      placeholder="Explica este apartado del proyecto..."
                    />
                  </div>

                  {/* Section Images */}
                  <div className="mt-2">
                    <label className="block text-sm font-medium text-text-secondary mb-2">
                      Imágenes de esta sección
                    </label>
                    <div className="space-y-2">
                      {section.images.map((url, imgIndex) => (
                        <div key={imgIndex} className="flex gap-2">
                          <input
                            type="url"
                            value={url}
                            onChange={(e) =>
                              updateSectionImage(
                                sIndex,
                                imgIndex,
                                e.target.value,
                              )
                            }
                            className="flex-1 px-4 py-2 text-sm bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss"
                            placeholder="Link de imagen"
                            aria-label={`URL de imagen ${imgIndex + 1} de la sección ${sIndex + 1}`}
                          />
                          <button
                            type="button"
                            onClick={() => removeSectionImage(sIndex, imgIndex)}
                            aria-label={`Eliminar imagen ${imgIndex + 1} de la sección ${sIndex + 1}`}
                            className="p-2 text-text-secondary hover:text-status-error rounded-sm transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addSectionImage(sIndex)}
                        className="text-sm font-medium text-brand-moss hover:text-brand-moss-hover transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Agregar imagen a la sección</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addSection}
              className="w-full py-3 border-2 border-dashed border-brand-moss/30 text-brand-moss bg-brand-moss/5 rounded-sm hover:border-brand-moss hover:bg-brand-moss/10 transition-all flex items-center justify-center gap-2 font-medium cursor-pointer"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>Añadir bloque de sección</span>
            </button>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-4">
          <Link
            href={`/admin/proyectos/${id}`}
            className="btn btn-outline text-sm"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary text-sm cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Save className="w-5 h-5" aria-hidden="true" />
                <span>Guardar cambios</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
