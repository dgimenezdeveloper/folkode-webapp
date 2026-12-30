// Ingreso con huella, rostro o PIN (passkeys). La verificación la hace el backend.
import { signIn } from 'next-auth/react'
import { startAuthentication } from '@simplewebauthn/browser'
import { fetchApi } from '@/services/api'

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

/** Pide la huella y abre (o renueva) la sesión. Con `credentialId`, solo la llave de este dispositivo. */
export async function entrarConHuella(credentialId?: string, redirectTo?: string) {
  const optionsJSON = await fetchApi<Parameters<typeof startAuthentication>[0]['optionsJSON']>(
    '/api/auth/passkeys/opciones-de-ingreso',
    { method: 'POST', body: JSON.stringify({ credentialId }) },
  )
  const respuesta = await startAuthentication({ optionsJSON })
  const resultado = await signIn('passkey', {
    respuesta: JSON.stringify(respuesta),
    redirect: false,
    ...(redirectTo ? { redirectTo } : {}),
  })
  return { id: respuesta.id, error: resultado?.error ? (resultado.code ?? resultado.error) : null }
}
