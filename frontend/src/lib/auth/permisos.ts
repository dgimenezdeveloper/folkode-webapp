// Reglas de visibilidad y acceso del panel por rol (#222).
// Prefijos restringidos exclusivamente a ADMIN; EDITOR solo gestiona /admin/proyectos.
const PREFIJOS_SOLO_ADMIN = [
  "/admin/clientes",
  "/admin/finanzas",
  "/admin/configuracion",
  "/admin/usuarios",
  "/admin/mensajes",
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

  // El dashboard (/admin) muestra métricas financieras y de clientes; EDITOR inicia en proyectos.
  if (pathname === "/admin" || pathname === "/admin/") return false;

  return !PREFIJOS_SOLO_ADMIN.some(
    (prefijo) => pathname === prefijo || pathname.startsWith(`${prefijo}/`),
  );
}

export function puedeEliminarProyectos(role?: string | null): boolean {
  return role === "ADMIN";
}

export function puedeVerClientesYFinanzas(role?: string | null): boolean {
  return role === "ADMIN";
}
