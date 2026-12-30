'use client'

import { use, useCallback } from 'react'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'
import { PageHeader } from '@/components/admin/PageHeader'
import { Cargando } from '@/components/admin/contenido/Cargando'
import { CamposDeMiembro, datosDeMiembro } from '@/components/admin/contenido/CamposDeMiembro'
import { Formulario } from '@/components/admin/contenido/Formulario'
import { useDatos } from '@/components/admin/contenido/useDatos'
import { teamService } from '@/services/team.service'

export default function EditarMiembroPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const cargar = useCallback((token: string) => teamService.get(id, token), [id])
  const { datos, falla, token } = useDatos(cargar)

  return (
    <div>
      <PageHeader title="Editar miembro" backHref="/admin/equipo" backLabel="Volver al equipo" />
      {falla && <AvisoDeCarga que="los datos del miembro" status={falla.status} />}
      {!datos && !falla && <Cargando />}
      {datos && (
        <Formulario
          volverA="/admin/equipo"
          exito="Miembro actualizado"
          guardar={(form) => teamService.update(id, datosDeMiembro(form), token)}
        >
          {(errores) => <CamposDeMiembro errores={errores} inicial={datos} />}
        </Formulario>
      )}
    </div>
  )
}
