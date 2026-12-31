// Reglas de visibilidad y acceso del panel por rol (#222).
// Política fail-closed: EDITOR solo gestiona proyectos, testimonios y equipo (#222, #228); toda ruta nueva bajo /admin queda restringida a ADMIN.
const RUTAS_PERMITIDAS_EDITOR = [
  "/admin/proyectos",
  "/admin/testimonios",
  "/admin/equipo",
  // Cada persona gestiona sus propios dispositivos (#359).
  "/admin/seguridad",
  // Configuración de cuenta y cambio de contraseña (#243).
  "/admin/configuracion",
] as const;

export function puedeAccederAlAdmin(role?: string | null): boolean {
  return role === "ADMIN" || role === "EDITOR";
}

export function rutaInicioAdmin(role?: string | null): string {
  return role === "EDITOR" ? "/admin/proyectos" : "/admin";
}

export function puedeVerRutaAdmin(
  pathname: string,
  role?: string | null,
): boolean {
  if (role === "ADMIN") return true;
  if (role !== "EDITOR") return false;

  return RUTAS_PERMITIDAS_EDITOR.some(
    (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`),
  );
}

export function puedeEliminarProyectos(role?: string | null): boolean {
  return role === "ADMIN";
}

export function puedeVerClientesYFinanzas(role?: string | null): boolean {
  return role === "ADMIN";
}