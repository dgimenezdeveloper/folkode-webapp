const PANEL = '/admin'

// El proxy manda `callbackUrl` como URL absoluta: se toma solo la ruta, y solo si es del panel.
// El origen se descarta, así nunca se sale del sitio.
export function destinoSeguro(callbackUrl: string | null): string {
  if (!callbackUrl) return PANEL
  try {
    const { pathname, search, hash } = new URL(callbackUrl, 'http://localhost')
    const esDelPanel = pathname === PANEL || pathname.startsWith(`${PANEL}/`)
    return esDelPanel ? pathname + search + hash : PANEL
  } catch {
    return PANEL
  }
}
