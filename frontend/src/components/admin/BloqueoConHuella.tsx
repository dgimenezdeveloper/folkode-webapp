'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { signOut, useSession } from 'next-auth/react'
import { Fingerprint } from 'lucide-react'
import {
  CLAVE_ABIERTO,
  CLAVE_OCULTA,
  dispositivoActivado,
  marcarAbierto,
  olvidarDispositivo,
  verificarHuella,
} from '@/lib/auth/huella'

/** Tiempo fuera de la app a partir del cual se vuelve a pedir la huella. */
export const ESPERA_PARA_BLOQUEAR_MS = 60_000

const salir = () => {
  sessionStorage.removeItem(CLAVE_ABIERTO)
  void signOut({ callbackUrl: '/admin/login' })
}

/**
 * Tapa el panel hasta que se ponga la huella, solo donde se activó. Protege la pantalla si alguien
 * agarra el teléfono; lo que corta el acceso es dar de baja el dispositivo.
 * El contenido sigue montado, para no perder un formulario a medio cargar.
 */
export function BloqueoConHuella({ children }: { children: React.ReactNode }) {
  const idDeLaSesion = useSession().data?.user?.id
  // Se recuerda la última cuenta: si la sesión deja de leerse (sin conexión), el bloqueo se mantiene.
  const [userId, setUserId] = useState(() => idDeLaSesion ?? dispositivoActivado()?.userId)
  if (idDeLaSesion && idDeLaSesion !== userId) setUserId(idDeLaSesion)
  const [estado, setEstado] = useState<'decidiendo' | 'libre' | 'bloqueado'>('decidiendo')
  const [aviso, setAviso] = useState('')
  const pidiendo = useRef(false)
  // Para pedir la huella sola una vez por bloqueo: mostrarla puede ocultar la página y volver.
  const bloqueado = useRef(false)

  const desbloquear = useCallback(async () => {
    const dispositivo = dispositivoActivado()
    if (!dispositivo || pidiendo.current) return
    pidiendo.current = true
    setAviso('')
    try {
      if ((await verificarHuella(dispositivo.id)) === 'dada-de-baja') {
        olvidarDispositivo()
        salir()
        return
      }
      bloqueado.current = false
      marcarAbierto()
      sessionStorage.removeItem(CLAVE_OCULTA)
      setEstado('libre')
    } catch {
      setAviso('No se pudo desbloquear. Probá de nuevo o entrá con tu contraseña.')
    } finally {
      pidiendo.current = false
    }
  }, [])

  useEffect(() => {
    if (!userId) return
    const activado = () => dispositivoActivado()?.userId === userId
    const demorado = () => {
      const desde = Number(sessionStorage.getItem(CLAVE_OCULTA))
      return desde > 0 && Date.now() - desde > ESPERA_PARA_BLOQUEAR_MS
    }
    const revisar = () => {
      const volvioTarde = demorado()
      const bloquear = activado() && (sessionStorage.getItem(CLAVE_ABIERTO) !== '1' || volvioTarde)
      sessionStorage.removeItem(CLAVE_OCULTA)
      if (!bloquear) {
        setEstado((actual) => (actual === 'bloqueado' ? actual : 'libre'))
        return
      }
      sessionStorage.removeItem(CLAVE_ABIERTO)
      setEstado('bloqueado')
      const reciente = bloqueado.current && !volvioTarde
      bloqueado.current = true
      if (!reciente) void desbloquear()
    }
    const alCambiar = () => {
      if (document.visibilityState === 'hidden') sessionStorage.setItem(CLAVE_OCULTA, String(Date.now()))
      else revisar()
    }

    revisar()
    document.addEventListener('visibilitychange', alCambiar)
    return () => document.removeEventListener('visibilitychange', alCambiar)
  }, [userId, desbloquear])

  const libre = estado === 'libre' || !userId

  return (
    <>
      <div className={libre ? 'contents' : 'invisible'} inert={!libre}>
        {children}
      </div>
      {!libre && estado === 'bloqueado' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bloqueo-titulo"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-canvas p-6 text-center"
        >
          <Fingerprint className="w-14 h-14 text-brand-moss" aria-hidden="true" />
          <h2 id="bloqueo-titulo" className="text-xl font-display font-bold text-text-primary m-0">
            Panel bloqueado
          </h2>
          {aviso && (
            <p role="alert" className="text-sm text-text-secondary max-w-xs m-0">
              {aviso}
            </p>
          )}
          <button type="button" autoFocus onClick={() => void desbloquear()} className="btn btn-primary w-full max-w-xs">
            Desbloquear
          </button>
          <button type="button" onClick={salir} className="btn btn-sm btn-outline w-full max-w-xs">
            Entrar con contraseña
          </button>
        </div>
      )}
    </>
  )
}
