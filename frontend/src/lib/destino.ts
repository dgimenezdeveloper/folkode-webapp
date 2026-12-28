import { puedeVerRutaAdmin, rutaInicioAdmin } from '@/lib/auth/permisos'

const PANEL = '/admin'

// El proxy manda `callbackUrl` como URL absoluta: se toma solo la ruta, y solo si es del panel.
// El origen se descarta, así nunca se sale del sitio. Con rol conocido, evita destinos sin permiso (ej. EDITOR -> /admin/proyectos).
export function destinoSeguro(callbackUrl: string | null, role?: string | null): string {
  const porDefecto = rutaInicioAdmin(role)
  if (!callbackUrl) return porDefecto
  try {
    const { pathname, search, hash } = new URL(callbackUrl, 'http://localhost')
    const esDelPanel = pathname === PANEL || pathname.startsWith(`${PANEL}/`)
    if (!esDelPanel) return porDefecto
    if (role && !puedeVerRutaAdmin(pathname, role)) return porDefecto
    return pathname + search + hash
  } catch {
    return porDefecto
  }
}
