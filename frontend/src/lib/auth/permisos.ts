// Reglas de visibilidad y acceso del panel por rol (#222).
// Prefijos restringidos exclusivamente a ADMIN; el resto de /admin (ej. /admin, /admin/proyectos)
// queda habilitado para ADMIN y EDITOR.
// TODO: confirmar con Tech Lead si /admin/mensajes se mantiene solo para ADMIN o pasa a ambos.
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

export function puedeVerRutaAdmin(
  pathname: string,
  role?: string | null,
): boolean {
  if (role === "ADMIN") return true;
  if (role !== "EDITOR") return false;

  return !PREFIJOS_SOLO_ADMIN.some(
    (prefijo) => pathname === prefijo || pathname.startsWith(`${prefijo}/`),
  );
}
