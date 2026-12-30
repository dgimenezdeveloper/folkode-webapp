// Igual que `expiresIn` del JWT que emite el backend (auth.service.js).
export const DURACION_SESION = 21 * 24 * 60 * 60

// Lee `exp` sin verificar la firma: la verifica el backend. Si no se puede leer, decide el backend.
export function tokenVencido(token: unknown): boolean {
  if (typeof token !== 'string') return false
  try {
    const carga = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(carga))
    return typeof exp === 'number' && exp * 1000 <= Date.now()
  } catch {
    return false
  }
}
