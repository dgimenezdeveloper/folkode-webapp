'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { ApiError } from '@/services/api'
import { getAccessToken } from '@/lib/auth/getAccessToken'

/** Carga datos del panel con el token de la sesión. `falla` guarda el estado HTTP, si lo hubo. */
export function useDatos<T>(cargar: (token: string) => Promise<T>) {
  const { data: session } = useSession()
  const token = getAccessToken(session)
  const [datos, setDatos] = useState<T | null>(null)
  const [falla, setFalla] = useState<{ status?: number } | null>(null)

  useEffect(() => {
    if (!token) return
    let vigente = true
    cargar(token)
      .then((d) => vigente && setDatos(d))
      .catch((error) => {
        console.error(error)
        if (vigente) setFalla({ status: error instanceof ApiError ? error.status : undefined })
      })
    return () => {
      vigente = false
    }
  }, [cargar, token])

  return { datos, setDatos, falla, token }
}
