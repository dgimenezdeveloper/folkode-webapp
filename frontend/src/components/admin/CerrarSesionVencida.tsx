'use client'

import { useEffect } from 'react'
import { cerrarSesionVencida } from '@/lib/auth/cerrarSesionVencida'

/** Cierra la sesión desde una página de servidor que recibió un 401. */
export function CerrarSesionVencida() {
  useEffect(() => {
    void cerrarSesionVencida()
  }, [])
  return null
}
