'use client'

import { useSession } from 'next-auth/react'
import { PageHeader } from '@/components/admin/PageHeader'
import { CamposDeMiembro, datosDeMiembro } from '@/components/admin/contenido/CamposDeMiembro'
import { Formulario } from '@/components/admin/contenido/Formulario'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { teamService } from '@/services/team.service'

export default function NuevoMiembroPage() {
  const { data: session } = useSession()
  const token = getAccessToken(session)

  return (
    <div>
      <PageHeader title="Nuevo miembro" backHref="/admin/equipo" backLabel="Volver al equipo" />
      <Formulario
        volverA="/admin/equipo"
        exito="Miembro creado"
        guardar={(form) => teamService.create(datosDeMiembro(form), token)}
      >
        {(errores) => <CamposDeMiembro errores={errores} />}
      </Formulario>
    </div>
  )
}
