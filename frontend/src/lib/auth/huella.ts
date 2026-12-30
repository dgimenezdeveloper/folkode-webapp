// Ingreso con huella, rostro o PIN (passkeys). La verificación la hace el backend.
import { signIn } from 'next-auth/react'
import { startAuthentication } from '@simplewebauthn/browser'
import { ApiError, fetchApi } from '@/services/api'

export const CLAVE_DEL_DISPOSITIVO = 'folkode:huella'
/** En sessionStorage: se borra al cerrar la app, y entonces se vuelve a pedir la huella. */
export const CLAVE_ABIERTO = 'folkode:abierto'
export const CLAVE_OCULTA = 'folkode:oculta'

export interface Dispositivo {
  id: string
  userId: string
}

// El almacenamiento puede estar bloqueado: sin él no hay bloqueo, pero el panel funciona.
export function dispositivoActivado(): Dispositivo | null {
  try {
    const dato = JSON.parse(localStorage.getItem(CLAVE_DEL_DISPOSITIVO) ?? 'null')
    return typeof dato?.id === 'string' && typeof dato?.userId === 'string' ? dato : null
  } catch {
    return null
  }
}

export function recordarDispositivo(dispositivo: Dispositivo) {
  localStorage.setItem(CLAVE_DEL_DISPOSITIVO, JSON.stringify(dispositivo))
}

export function olvidarDispositivo() {
  localStorage.removeItem(CLAVE_DEL_DISPOSITIVO)
}

export function marcarAbierto() {
  sessionStorage.setItem(CLAVE_ABIERTO, '1')
}

async function pedirFirma(credentialId?: string) {
  const optionsJSON = await fetchApi<Parameters<typeof startAuthentication>[0]['optionsJSON']>(
    '/api/auth/passkeys/opciones-de-ingreso',
    { method: 'POST', body: JSON.stringify({ credentialId }) },
  )
  return startAuthentication({ optionsJSON })
}

/**
 * Comprueba la huella para desbloquear. No toca la sesión: cambiar el token haría que las pantallas
 * de edición volvieran a cargar y pisaran lo que se está escribiendo.
 */
export async function verificarHuella(credentialId: string): Promise<'ok' | 'dada-de-baja'> {
  const respuesta = await pedirFirma(credentialId)
  try {
    await fetchApi('/api/auth/passkeys/ingresar', { method: 'POST', body: JSON.stringify({ respuesta }) })
    return 'ok'
  } catch (error) {
    if (error instanceof ApiError && error.code === 'UNKNOWN_PASSKEY') return 'dada-de-baja'
    throw error
  }
}

/** Pide la huella y abre la sesión. */
export async function entrarConHuella(redirectTo?: string) {
  const respuesta = await pedirFirma()
  const resultado = await signIn('passkey', {
    respuesta: JSON.stringify(respuesta),
    redirect: false,
    ...(redirectTo ? { redirectTo } : {}),
  })
  return { id: respuesta.id, error: resultado?.error ? (resultado.code ?? resultado.error) : null }
}
