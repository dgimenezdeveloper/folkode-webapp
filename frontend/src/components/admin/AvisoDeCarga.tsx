import { CerrarSesionVencida } from './CerrarSesionVencida'

/** Aviso cuando no se pudieron cargar datos del admin: un error no debe verse como «sin datos» ni como $ 0. */
export function AvisoDeCarga({ que, status }: { que: string; status?: number }) {
  return (
    <div role="alert" className="bg-status-error/10 border border-status-error/40 text-text-primary text-sm p-3 rounded-sm mb-4">
      {status === 401 && <CerrarSesionVencida />}
      {status === 401
        ? 'Tu sesión venció. Volvé a iniciar sesión.'
        : status === 403
          ? `No tenés permisos para ver ${que}.`
          : `No se pudieron cargar ${que}. Probá recargar la página.`}
    </div>
  )
}
