"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FiArrowLeft,
  FiSave,
  FiLoader,
  FiPlus,
  FiX,
  FiImage,
  FiAlignLeft,
} from "react-icons/fi";
import { ProjectCategory, ProjectStatus } from "@/lib/db/types";
import { useSession } from "next-auth/react";
import { clientService } from "@/services/client.service";
import { projectService } from "@/services/project.service";
import { ApiErrorDetail } from "@/services/api";
import { extractFormErrors } from "@/lib/form-errors";

interface Client {
  id: string;
  name: string;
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

// Acepta cualquier URL http(s) que el backend también acepte, incluido localhost.
function esUrlHttp(valor: string): boolean {
  try {
    const url = new URL(valor);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function quitarErroresDe(errores: Record<string, string>, prefijo: string) {
  return Object.fromEntries(
    Object.entries(errores).filter(([clave]) => !clave.startsWith(prefijo)),
  );
}

// Posición en el formulario de cada entrada que se envía (las vacías se descartan).
function posicionesCompletas<T>(entradas: T[], texto: (entrada: T) => string) {
  return entradas.flatMap((entrada, i) =>
    texto(entrada).trim() !== "" ? [i] : [],
  );
}

// Traduce `images.N.*` y `sections.N.*` del backend a la posición real en el formulario.
function reubicarErrores(
  errores: Record<string, string>,
  posicionesDeImagenes: number[],
  posicionesDeSecciones: number[],
) {
  const resultado: Record<string, string> = {};
  for (const [campo, mensaje] of Object.entries(errores)) {
    const coincidencia = /^(images|sections)\.(\d+)(\..+)?$/.exec(campo);
    if (!coincidencia) {
      resultado[campo] = mensaje;
      continue;
    }
    const [, grupo, indice, resto = ""] = coincidencia;
    const posiciones =
      grupo === "images" ? posicionesDeImagenes : posicionesDeSecciones;
    resultado[`${grupo}.${posiciones[Number(indice)] ?? indice}${resto}`] =
      mensaje;
  }
  return resultado;
}

export default function NewProjectPage() {
  const [submitDetails, setSubmitDetails] = useState<ApiErrorDetail[]>([]);
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [technologies, setTechnologies] = useState<string[]>([]);
  const [newTech, setNewTech] = useState("");
  const techSuggestions = commonTechnologies.filter(
    (tech) =>
      tech.toLowerCase().includes(newTech.toLowerCase()) &&
      !technologies.includes(tech),
  );
  const techDropdownRef = useRef<HTMLDivElement | null>(null);
  const [imageUrls, setImageUrls] = useState<string[]>([""]);
  const [sections, setSections] = useState([
    { title: "", description: "", images: [""] },
  ]);
  const [clientErrors, setErrors] = useState<Record<string, string>>({});
  // Errores que devolvió el backend: se muestran junto a su campo, pero no bloquean el reenvío.
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const errors = { ...serverErrors, ...clientErrors };
  const hasErrors = Object.keys(clientErrors).length > 0;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitErrorRef = useRef<HTMLDivElement | null>(null);
  const [activeTechIndex, setActiveTechIndex] = useState(-1);

  const { data: session } = useSession();
  const token = (session as { accessToken?: string })?.accessToken;
  const esEditor = session?.user?.role === "EDITOR";

  useEffect(() => {
    if (token && !esEditor) {
      clientService
        .getClients(token)
        .then((data) => {
          if (Array.isArray(data)) setClients(data);
        })
        .catch(console.error);
    }
  }, [token, esEditor]);

  const clearServerError = (field: string) => {
    setServerErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const clearFieldError = (field: string) => {
    clearServerError(field);
    setErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const addTechnology = (tech: string) => {
    if (tech && !technologies.includes(tech)) {
      setTechnologies([...technologies, tech]);
      clearFieldError("technologies");
    }
    setNewTech("");
    setActiveTechIndex(-1);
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
    setErrors((prev) => quitarErroresDe(prev, "images."));
    setServerErrors((prev) => quitarErroresDe(prev, "images."));
  };

  // --- Manejo de Secciones ---
  const addSection = () => {
    setSections([...sections, { title: "", description: "", images: [""] }]);
  };

  const removeSection = (index: number) => {
    setSections(sections.filter((_, i) => i !== index));
    setErrors((prev) => quitarErroresDe(prev, "sections."));
    setServerErrors((prev) => quitarErroresDe(prev, "sections."));
  };

  const updateSection = (
    index: number,
    field: "title" | "description",
    value: string,
  ) => {
    setSections((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    );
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
    clearFieldError(`sections.${sectionIndex}.images`);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);

    const newErrors: Record<string, string> = {};

    const title = formData.get("title") as string;
    const slug = formData.get("slug") as string;
    const description = formData.get("description") as string;
    const category = formData.get("category") as string;
    const status = formData.get("status") as string;

    if (!title.trim()) newErrors.title = "El título es obligatorio";
    if (!slug.trim()) newErrors.slug = "El slug es obligatorio";
    if (!description.trim())
      newErrors.description = "La descripción es obligatoria";
    if (!category) newErrors.category = "Debes seleccionar una categoría";
    if (!status) newErrors.status = "Debes seleccionar un estado";

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      const firstError = Object.keys(newErrors)[0];
      const field = document.getElementById(firstError);

      field?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      (field as HTMLElement)?.focus();
      return;
    }

    setSubmitError(null);
    setSubmitDetails([]);
    setServerErrors({});
    setIsLoading(true);

    // El backend numera lo que recibe, ya sin las entradas vacías: guardamos a qué
    // posición del formulario corresponde cada una para mostrar el error en su campo.
    const posicionesDeImagenes = posicionesCompletas(imageUrls, (url) => url);
    const posicionesDeSecciones = posicionesCompletas(
      sections,
      (sec) => sec.title,
    );

    const data = {
      title: formData.get("title") as string,
      slug: formData.get("slug") as string,
      description: formData.get("description") as string,
      shortDesc: formData.get("shortDesc") as string,
      category: formData.get("category") as ProjectCategory,
      status: formData.get("status") as ProjectStatus,
      featured: formData.get("featured") === "on",
      demoUrl: (formData.get("demoUrl") as string) || null,
      liveUrl: (formData.get("liveUrl") as string) || null,
      githubUrl: (formData.get("githubUrl") as string) || null,
      clientId: (formData.get("clientId") as string) || null,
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
      const project = await projectService.createProject(
        data as unknown as Parameters<typeof projectService.createProject>[0],
        token,
      );

      router.push(`/admin/proyectos/${project.id}`);
    } catch (error) {
      console.error("Error creating project:", error);
      const parsed = extractFormErrors(error, "Error al crear el proyecto");
      setSubmitError(parsed.message);
      setSubmitDetails(parsed.details);

      setServerErrors(
        reubicarErrores(
          parsed.fieldErrors,
          posicionesDeImagenes,
          posicionesDeSecciones,
        ),
      );

      setTimeout(() => {
        submitErrorRef.current?.focus();
      }, 0);
    } finally {
      setIsLoading(false);
    }
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  };

  // En validateField: usar updater funcional
  const validateField = (name: string, value: string) => {
    clearServerError(name);
    setErrors((prev) => {
      const newErrors = { ...prev };

      switch (name) {
        case "title":
          if (!value.trim()) newErrors.title = "El título es obligatorio";
          else delete newErrors.title;
          break;

        case "slug":
          if (!value.trim()) {
            newErrors.slug = "El slug es obligatorio";
          } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
            newErrors.slug =
              "El slug solo puede contener letras minúsculas, números y guiones";
          } else {
            delete newErrors.slug;
          }
          break;

        case "description":
          if (!value.trim())
            newErrors.description = "La descripción es obligatoria";
          else delete newErrors.description;
          break;

        case "category":
          if (!value) newErrors.category = "Debes seleccionar una categoría";
          else delete newErrors.category;
          break;

        case "status":
          if (!value) newErrors.status = "Debes seleccionar un estado";
          else delete newErrors.status;
          break;

        case "liveUrl":
        case "demoUrl":
        case "githubUrl":
          if (value && !esUrlHttp(value)) {
            newErrors[name] = "Debe ser una URL válida";
          } else {
            delete newErrors[name];
          }
          break;

        default:
          delete newErrors[name];
          break;
      }

      return newErrors;
    });
  };
  // Cerrar dropdown de tecnologías al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        techDropdownRef.current &&
        !techDropdownRef.current.contains(event.target as Node)
      ) {
        setNewTech("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleTechKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveTechIndex((prev) =>
        prev < techSuggestions.length - 1 ? prev + 1 : prev,
      );
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveTechIndex((prev) => (prev > 0 ? prev - 1 : prev));
    }

    if (e.key === "Enter") {
      e.preventDefault();

      if (activeTechIndex >= 0 && techSuggestions[activeTechIndex]) {
        addTechnology(techSuggestions[activeTechIndex]);
      } else {
        addTechnology(newTech);
      }
    }

    if (e.key === "Escape") {
      setNewTech("");
      setActiveTechIndex(-1);
    }
  };

  return (
    <section className="p-5">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/proyectos"
          aria-label="Volver a proyectos"
          className="p-2 text-text-secondary hover:text-text-primary hover:bg-surface rounded-sm transition-colors inline-flex items-center border border-border-subtle mb-2 gap-2 font-medium"
        >
          <FiArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-4xl font-display font-extrabold text-text-primary">
            Nuevo Proyecto
          </h1>
          <p className="text-text-secondary mt-1">
            Completa la información del proyecto
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6" aria-busy={isLoading}>
        <fieldset
          disabled={isLoading}
          className={`${isLoading ? "opacity-70 pointer-events-none" : "flex flex-col gap-4"}`}
        >
          {/* Basic Info */}
          <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
            <h2 className="text-2xl font-display font-bold text-text-primary mb-4">
              Información básica
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="title"
                  className="block text-sm font-medium text-text-secondary mb-2"
                >
                  Título del proyecto <span aria-hidden="true">*</span>
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  required
                  aria-required="true"
                  aria-invalid={!!errors.title}
                  aria-describedby={errors.title ? "title-error" : undefined}
                  className="bg-canvas text-text-primary placeholder:text-text-muted w-full px-4 py-2.5 border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="Mi proyecto increíble"
                  onChange={(e) => {
                    validateField("title", e.target.value);

                    const slugInput = document.getElementById(
                      "slug",
                    ) as HTMLInputElement;
                    if (slugInput && !slugInput.dataset.modified) {
                      const generated = generateSlug(e.target.value);
                      slugInput.value = generated;
                      if (generated) clearFieldError("slug");
                    }
                  }}
                />
                {errors.title && (
                  <p
                    id="title-error"
                    role="alert"
                    className="text-sm text-status-error mt-1"
                  >
                    {errors.title}
                  </p>
                )}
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
                  aria-required="true"
                  aria-invalid={!!errors.slug}
                  aria-describedby={errors.slug ? "slug-error" : undefined}
                  className="bg-canvas text-text-primary placeholder:text-text-muted w-full px-4 py-2.5 border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="mi-proyecto-increible"
                  onChange={(e) => {
                    validateField("slug", e.target.value);
                    e.target.dataset.modified = "true";
                  }}
                />
                {errors.slug && (
                  <p
                    id="slug-error"
                    role="alert"
                    className="text-sm text-status-error mt-1"
                  >
                    {errors.slug}
                  </p>
                )}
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
                  maxLength={160}
                  aria-invalid={!!errors.shortDesc}
                  aria-describedby={
                    errors.shortDesc ? "shortDesc-error" : undefined
                  }
                  onChange={(e) => validateField("shortDesc", e.target.value)}
                  className="bg-canvas text-text-primary placeholder:text-text-muted w-full px-4 py-2.5 border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="Una breve descripción para mostrar en la lista"
                />
                {errors.shortDesc && (
                  <p
                    id="shortDesc-error"
                    role="alert"
                    className="text-sm text-status-error mt-1"
                  >
                    {errors.shortDesc}
                  </p>
                )}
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
                  required
                  rows={4}
                  aria-required="true"
                  aria-invalid={!!errors.description}
                  aria-describedby={
                    errors.description ? "description-error" : undefined
                  }
                  className="bg-canvas text-text-primary placeholder:text-text-muted w-full px-4 py-2.5 border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors resize-none"
                  placeholder="Describe el proyecto en detalle..."
                  onChange={(e) => validateField("description", e.target.value)}
                />
                {errors.description && (
                  <p
                    id="description-error"
                    role="alert"
                    className="text-sm text-status-error mt-1"
                  >
                    {errors.description}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Category & Status */}
          <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
            <h2 className="text-2xl font-display font-bold text-text-primary mb-4">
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
                  required
                  aria-invalid={!!errors.category}
                  className="w-full px-4 py-3 bg-canvas text-text-primary placeholder:text-text-muted border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  onChange={(e) => validateField("category", e.target.value)}
                >
                  <option value="">Selecciona una categoría</option>

                  {categoryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p
                    role="alert"
                    className="text-sm text-status-error mt-1 mb-0"
                  >
                    {errors.category}
                  </p>
                )}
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
                  required
                  aria-invalid={!!errors.status}
                  className="w-full px-4 py-2.5 bg-canvas text-text-primary placeholder:text-text-muted border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  onChange={(e) => validateField("status", e.target.value)}
                >
                  <option value="">Selecciona un estado</option>

                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.status && (
                  <p
                    role="alert"
                    className="text-sm text-status-error mt-1 mb-0"
                  >
                    {errors.status}
                  </p>
                )}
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
                    aria-invalid={!!errors.clientId}
                    className="w-full px-4 py-2.5 bg-canvas text-text-primary placeholder:text-text-muted border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                    onChange={(e) => validateField("clientId", e.target.value)}
                  >
                    <option value="">Sin cliente asignado</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                  {errors.clientId && (
                    <p
                      role="alert"
                      className="text-sm text-status-error mt-1 mb-0"
                    >
                      {errors.clientId}
                    </p>
                  )}
                </div>
              )}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="featured"
                  name="featured"
                  onChange={() => clearFieldError("featured")}
                  className="w-5 h-5 accent-brand-moss border-border-default rounded-sm focus:ring-brand-moss"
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
            <h2 className="text-2xl font-display font-bold text-text-primary mb-4">
              Enlaces
            </h2>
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
                  aria-invalid={!!errors.liveUrl}
                  aria-describedby={
                    errors.liveUrl ? "liveUrl-error" : undefined
                  }
                  onChange={(e) => validateField("liveUrl", e.target.value)}
                  className="bg-canvas text-text-primary placeholder:text-text-muted w-full px-4 py-2.5 border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="https://ejemplo.com"
                />
                {errors.liveUrl && (
                  <p
                    id="liveUrl-error"
                    role="alert"
                    className="text-sm text-status-error mt-1"
                  >
                    {errors.liveUrl}
                  </p>
                )}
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
                  aria-invalid={!!errors.demoUrl}
                  aria-describedby={
                    errors.demoUrl ? "demoUrl-error" : undefined
                  }
                  onChange={(e) => validateField("demoUrl", e.target.value)}
                  className="bg-canvas text-text-primary placeholder:text-text-muted w-full px-4 py-2.5 border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="https://demo.ejemplo.com"
                />
                {errors.demoUrl && (
                  <p
                    id="demoUrl-error"
                    role="alert"
                    className="text-sm text-status-error mt-1"
                  >
                    {errors.demoUrl}
                  </p>
                )}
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
                  aria-invalid={!!errors.githubUrl}
                  aria-describedby={
                    errors.githubUrl ? "githubUrl-error" : undefined
                  }
                  onChange={(e) => validateField("githubUrl", e.target.value)}
                  className="bg-canvas text-text-primary placeholder:text-text-muted w-full px-4 py-2.5 border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="https://github.com/user/repo"
                />
                {errors.githubUrl && (
                  <p
                    id="githubUrl-error"
                    role="alert"
                    className="text-sm text-status-error mt-1"
                  >
                    {errors.githubUrl}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Technologies */}
          <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
            <h2 className="text-2xl font-display font-bold text-text-primary mb-4">
              Tecnologías
            </h2>

            {/* Selected technologies */}
            {technologies.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {technologies.map((tech) => (
                  <span
                    key={tech}
                    className="w-fit inline-flex items-center justify-between gap-1 px-3 py-1.5 bg-surface-elevated rounded-sm text-sm"
                  >
                    {tech}
                    <button
                      type="button"
                      onClick={() => removeTechnology(tech)}
                      aria-label={`Quitar la tecnología ${tech}`}
                      className="hover:text-status-error transition-colors cursor-pointer"
                    >
                      <FiX className="w-4 h-4" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {errors.technologies && (
              <p
                id="technologies-error"
                role="alert"
                className="text-sm text-status-error mb-4"
              >
                {errors.technologies}
              </p>
            )}

            {/* Add technology */}
            <div
              ref={techDropdownRef}
              className="relative flex flex-wrap gap-2 mb-4"
            >
              <input
                type="text"
                role="combobox"
                value={newTech}
                aria-autocomplete="list"
                aria-controls="tech-suggestions"
                aria-expanded={Boolean(newTech && techSuggestions.length > 0)}
                aria-haspopup="listbox"
                onChange={(e) => {
                  setNewTech(e.target.value);
                  setActiveTechIndex(-1);
                }}
                onKeyDown={(e) => {
                  handleTechKeyDown(e);
                }}
                className="bg-canvas text-text-primary placeholder:text-text-muted flex-1 px-4 py-2.5 border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                placeholder="Agregar tecnología..."
              />

              <button
                type="button"
                onClick={() => addTechnology(newTech)}
                aria-label="Agregar la tecnología escrita"
                className="px-4 py-2.5 bg-surface-elevated text-text-primary hover:text-brand-moss cursor-pointer rounded-sm hover:bg-surface-hover transition-colors"
              >
                <FiPlus className="w-5 h-5" />
              </button>
              {newTech && techSuggestions.length > 0 && (
                <div
                  id="tech-suggestions"
                  role="listbox"
                  className="absolute top-full left-0 z-10 mt-1 border border-border-subtle rounded-sm bg-surface-elevated shadow-elevated max-h-40 overflow-y-auto"
                >
                  {techSuggestions.map((tech, idx) => (
                    <button
                      role="option"
                      aria-selected={activeTechIndex === idx}
                      key={tech}
                      type="button"
                      onClick={() => addTechnology(tech)}
                      className={`block w-full text-left px-4 py-2 ${activeTechIndex === idx ? "bg-surface-hover" : ""}`}
                    >
                      {tech}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Common technologies */}
            <div className="flex flex-wrap gap-2">
              {commonTechnologies
                .filter((t) => !technologies.includes(t))
                .map((tech) => (
                  <button
                    key={tech}
                    type="button"
                    onClick={() => addTechnology(tech)}
                    className="px-3 py-1.5 bg-surface-elevated cursor-pointer text-text-secondary rounded-sm text-sm hover:bg-surface-hover transition-colors"
                  >
                    + {tech}
                  </button>
                ))}
            </div>
          </div>

          {/* Images */}
          <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
            <h2 className="text-2xl font-display font-bold text-text-primary mb-4">
              Imágenes
            </h2>
            <div className="space-y-3">
              {imageUrls.map((url, index) => (
                <div key={index} className="mb-4">
                  <div className="flex gap-2 items-center">
                    <div className="flex-1 relative">
                      <FiImage className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary w-5 h-5" />
                      <input
                        type="url"
                        value={url}
                        aria-label={`URL de imagen ${index + 1}`}
                        aria-invalid={!!errors[`images.${index}.url`]}
                        onChange={(e) => updateImageUrl(index, e.target.value)}
                        className="bg-canvas text-text-primary placeholder:text-text-muted w-full pl-10 pr-4 py-2.5 border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                        placeholder="https://ejemplo.com/imagen.jpg"
                      />
                    </div>
                    {imageUrls.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeImageUrl(index)}
                        aria-label={`Quitar la imagen ${index + 1}`}
                        className="p-2.5 text-text-secondary hover:text-status-error hover:bg-status-error/10 rounded-sm transition-colors"
                      >
                        <FiX className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                  {errors[`images.${index}.url`] && (
                    <p role="alert" className="text-sm text-status-error mt-1">
                      {errors[`images.${index}.url`]}
                    </p>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addImageUrl}
                className="w-full py-2.5 cursor-pointer hover:bg-surface-hover border-2 border-dashed border-border-default text-text-secondary rounded-sm hover:border-brand-moss hover:text-brand-moss transition-colors flex items-center justify-center gap-2"
              >
                <FiPlus className="w-5 h-5" />
                Agregar otra imagen
              </button>
            </div>
          </div>

          {/* Sections */}
          <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
            <h2 className="text-2xl font-display font-bold text-text-primary mb-4">
              Secciones Detalladas
            </h2>
            <p className="text-sm text-text-secondary mb-6">
              Agrega casos de estudio, explicaciones técnicas o características
              específicas de tu proyecto.
            </p>

            <div className="space-y-8">
              {sections.map((section, sIndex) => (
                <div
                  key={sIndex}
                  className="p-5 border border-border-subtle rounded-md bg-surface-elevated relative"
                >
                  {sections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSection(sIndex)}
                      aria-label={`Quitar la sección ${sIndex + 1}`}
                      className="absolute top-4 cursor-pointer right-4 p-2 text-text-secondary hover:text-status-error hover:bg-status-error/10 rounded-sm transition-colors"
                    >
                      <FiX className="w-5 h-5" />
                    </button>
                  )}

                  <h3 className="font-medium text-2xl text-text-secondary mt-0 mb-4 mx-0 flex items-center gap-2">
                    <FiAlignLeft className="w-5 h-5" />
                    Sección {sIndex + 1}
                  </h3>

                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label
                        htmlFor={`section-${sIndex}-title`}
                        className="block text-sm font-medium text-text-secondary mb-2"
                      >
                        Título de la sección
                      </label>
                      <input
                        type="text"
                        id={`section-${sIndex}-title`}
                        value={section.title}
                        aria-invalid={!!errors[`sections.${sIndex}.title`]}
                        onChange={(e) =>
                          updateSection(sIndex, "title", e.target.value)
                        }
                        className="bg-canvas text-text-primary placeholder:text-text-muted w-full px-4 py-2 border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                        placeholder="Ej. El Desafío Principal"
                      />
                      {errors[`sections.${sIndex}.title`] && (
                        <p
                          role="alert"
                          className="text-sm text-status-error mt-1"
                        >
                          {errors[`sections.${sIndex}.title`]}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor={`section-${sIndex}-description`}
                        className="block text-sm font-medium text-text-secondary mb-2"
                      >
                        Descripción
                      </label>
                      <textarea
                        id={`section-${sIndex}-description`}
                        rows={3}
                        value={section.description}
                        onChange={(e) =>
                          updateSection(sIndex, "description", e.target.value)
                        }
                        className="bg-canvas text-text-primary placeholder:text-text-muted w-full px-4 py-2 border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors resize-none"
                        placeholder="Explica este apartado del proyecto..."
                      />
                    </div>

                    {/* Section Images */}
                    <div className="mt-2">
                      <label className="block text-sm font-medium text-brand-moss mb-2">
                        Imágenes de esta sección
                      </label>
                      {errors[`sections.${sIndex}.images`] && (
                        <p
                          role="alert"
                          className="text-sm text-status-error mb-2"
                        >
                          {errors[`sections.${sIndex}.images`]}
                        </p>
                      )}
                      <div className="space-y-2">
                        {section.images.map((url, imgIndex) => (
                          <div key={imgIndex} className="flex gap-2">
                            <input
                              type="url"
                              value={url}
                              aria-label={`URL de imagen ${imgIndex + 1} de la sección ${sIndex + 1}`}
                              onChange={(e) =>
                                updateSectionImage(
                                  sIndex,
                                  imgIndex,
                                  e.target.value,
                                )
                              }
                              className="bg-canvas text-text-primary placeholder:text-text-muted flex-1 px-4 py-2 text-sm border border-border-default rounded-sm focus:ring-2 focus:ring-brand-moss"
                              placeholder="Link de imagen"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                removeSectionImage(sIndex, imgIndex)
                              }
                              aria-label={`Quitar la imagen ${imgIndex + 1} de la sección ${sIndex + 1}`}
                              className="p-2 px-3 text-text-secondary hover:text-status-error cursor-pointer bg-surface-elevated hover:bg-surface-hover rounded-sm transition-colors"
                            >
                              <FiX className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => addSectionImage(sIndex)}
                          className="text-sm border-2 border-dashed border-border-subtle rounded-sm font-medium text-brand-moss mt-3 cursor-pointer hover:text-text-primary transition-colors flex items-center text-left p-2 gap-2"
                        >
                          <FiPlus className="w-4 h-4" /> Agregar imagen a la
                          sección
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addSection}
                className="w-full py-3 mt-4 cursor-pointer hover:bg-surface-hover border-2 border-dashed border-brand-moss/30 text-brand-moss bg-brand-moss/5 rounded-sm hover:border-brand-moss hover:bg-brand-moss/10 transition-all flex items-center justify-center gap-2 font-medium"
              >
                <FiPlus className="w-5 h-5" />
                Añadir sección
              </button>
            </div>
          </div>
        </fieldset>

        {/* Submit */}
        <div className="flex flex-col md:flex-row justify-end gap-4">
          <Link href="/admin/proyectos" className="btn btn-outline text-center">
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={isLoading || hasErrors}
            aria-busy={isLoading}
            aria-live="polite"
            className="btn btn-primary disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
          >
            {isLoading ? (
              <>
                <FiLoader className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Guardando proyecto...</span>
              </>
            ) : (
              <>
                <FiSave className="w-5 h-5" />
                <span className="font-medium mb-0 w-fit h-fit">
                  Crear Proyecto
                </span>
              </>
            )}
          </button>
        </div>
      </form>

      {submitError && (
        <div
          role="alert"
          ref={submitErrorRef}
          tabIndex={-1}
          aria-live="assertive"
          className="mt-4 p-4 bg-status-error/10 border border-status-error text-status-error rounded-sm"
        >
          <p className="font-medium text-status-error mb-0">{submitError}</p>
          {submitDetails.length > 0 && (
            <ul className="mt-2 list-disc list-inside text-sm space-y-1">
              {submitDetails.map((d, idx) => (
                <li key={`${d.field}-${idx}`}>
                  {d.field ? <strong>{d.field}: </strong> : null}
                  {d.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
