'use client'

import { useState, useSyncExternalStore } from 'react'
import { signOut, useSession } from 'next-auth/react'
import { browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { Trash2 } from 'lucide-react'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { Cargando } from '@/components/admin/contenido/Cargando'
import { useDatos } from '@/components/admin/contenido/useDatos'
import { FormField } from '@/components/admin/FormField'
import { PageHeader } from '@/components/admin/PageHeader'
import {
  activarDispositivo,
  dispositivoActivado,
  mensajeDeActivacion,
  nombreSugerido,
  olvidarDispositivo,
} from '@/lib/auth/huella'
import { ApiError } from '@/services/api'
import { passkeyService, type Llave } from '@/services/passkey.service'
import { formatDate } from '@/lib/utils'

const sinCambios = () => () => {}

export default function SeguridadPage() {
  const userId = useSession().data?.user?.id
  const { datos: llaves, setDatos, falla, token } = useDatos(passkeyService.list)
  const admite = useSyncExternalStore(sinCambios, browserSupportsWebAuthn, () => true)
  const [password, setPassword] = useState('')
  const [nombre, setNombre] = useState<string | null>(null)
  const sugerido = useSyncExternalStore(sinCambios, nombreSugerido, () => '')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [aBorrar, setABorrar] = useState<Llave | null>(null)
  const [errorDeBaja, setErrorDeBaja] = useState<string | null>(null)

  const [cerrandoTodo, setCerrandoTodo] = useState(false)
  const [errorDeCierre, setErrorDeCierre] = useState<string | null>(null)

  const cerrarTodas = async () => {
    if (!token) return
    setOcupado(true)
    setErrorDeCierre(null)
    try {
      await passkeyService.closeSessions(token)
      await signOut({ callbackUrl: '/admin/login' })
    } catch (causa) {
      setErrorDeCierre(causa instanceof ApiError ? causa.message : 'No se pudieron cerrar las sesiones.')
      setOcupado(false)
    }
  }

  const activar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !userId) return
    if (!password) return setError('Escribí tu contraseña actual.')
    setOcupado(true)
    setError('')
    try {
      const llave = await activarDispositivo({ password, token, userId, nombre: (nombre ?? sugerido).trim() || 'Dispositivo' })
      setDatos((actuales) => [llave, ...(actuales ?? [])])
      setPassword('')
    } catch (causa) {
      setError(mensajeDeActivacion(causa))
    } finally {
      setOcupado(false)
    }
  }

  const darDeBaja = async () => {
    if (!token || !aBorrar) return
    setOcupado(true)
    setErrorDeBaja(null)
    try {
      await passkeyService.remove(aBorrar.id, token)
      if (dispositivoActivado()?.id === aBorrar.id) olvidarDispositivo()
      await signOut({ callbackUrl: '/admin/login' })
    } catch (causa) {
      setErrorDeBaja(causa instanceof ApiError ? causa.message : 'No se pudo dar de baja.')
      setOcupado(false)
    }
  }

  return (
    <div>
      <PageHeader title="Seguridad" description="Entrá con el mismo desbloqueo de tu dispositivo" />

      {falla && <AvisoDeCarga que="tus dispositivos" status={falla.status} />}

      <form onSubmit={activar} className="bg-surface rounded-md border border-border-subtle shadow-card p-4 mb-4 flex flex-col gap-3 max-w-xl" noValidate>
        <p className="text-sm text-text-secondary m-0">
          Al activarlo, la app te pide desbloquear cada vez que la abrís: con huella, rostro, PIN, patrón o contraseña de pantalla. Esos datos no salen del dispositivo.
        </p>
        {!admite && <p role="alert" className="text-sm text-text-primary m-0">Este navegador no admite entrar con huella.</p>}
        <FormField id="nombre" label="Nombre del dispositivo">
          <input id="nombre" className="campo" maxLength={60} value={nombre ?? sugerido} onChange={(e) => setNombre(e.target.value)} />
        </FormField>
        <FormField id="password" label="Contraseña actual" required error={error || undefined}>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="campo"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!error}
            aria-describedby={error ? 'password-error' : undefined}
          />
        </FormField>
        <button type="submit" disabled={ocupado || !admite} className="btn btn-sm btn-primary disabled:opacity-50">
          Activar en este dispositivo
        </button>
      </form>

      <h2 className="text-base font-display font-bold text-text-primary mb-2">Dispositivos activados</h2>
      {!llaves && !falla && <Cargando />}
      {llaves?.length === 0 && <p className="text-sm text-text-secondary">Todavía no activaste ninguno.</p>}
      <ul className="space-y-2 max-w-xl">
        {llaves?.map((llave) => (
          <li key={llave.id} className="flex items-center justify-between gap-3 bg-surface rounded-md border border-border-subtle p-4">
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p className="text-sm font-medium text-text-primary m-0">{llave.nombre}</p>
              <p className="text-xs text-text-secondary m-0 mt-1">
                Activado el {formatDate(llave.creadoEn)}
                {llave.usadoEn && ` · usado el ${formatDate(llave.usadoEn)}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setABorrar(llave)}
              aria-label={`Dar de baja ${llave.nombre}`}
              className="p-2 rounded-sm text-text-secondary hover:text-status-error hover:bg-status-error/10"
            >
              <Trash2 className="w-5 h-5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <h2 className="text-base font-display font-bold text-text-primary mt-6 mb-2">Sesiones</h2>
      <p className="text-sm text-text-secondary max-w-xl mt-0 mb-3">
        Si perdiste un dispositivo o entraste desde uno que no es tuyo, cerrá la sesión en todos.
      </p>
      <button type="button" onClick={() => setCerrandoTodo(true)} className="btn btn-sm btn-outline">
        Cerrar todas las sesiones
      </button>

      <ConfirmDialog
        isOpen={cerrandoTodo}
        onClose={() => setCerrandoTodo(false)}
        onConfirm={cerrarTodas}
        title="Cerrar todas las sesiones"
        description="Vas a tener que volver a entrar en todos tus dispositivos, también en este."
        confirmText="Cerrar sesiones"
        isLoading={ocupado}
        error={errorDeCierre}
      />

      <ConfirmDialog
        isOpen={!!aBorrar}
        onClose={() => setABorrar(null)}
        onConfirm={darDeBaja}
        title="Dar de baja dispositivo"
        description={`${aBorrar?.nombre ?? ''} ya no podrá entrar con huella. Por seguridad se cierran todas las sesiones, también esta.`}
        confirmText="Dar de baja"
        isLoading={ocupado}
        error={errorDeBaja}
      />
    </div>
  )
}
