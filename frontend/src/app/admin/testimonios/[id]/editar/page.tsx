'use client'

import { use, useCallback } from 'react'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'
import { PageHeader } from '@/components/admin/PageHeader'
import { Cargando } from '@/components/admin/contenido/Cargando'
import { CamposDeTestimonio, datosDeTestimonio } from '@/components/admin/contenido/CamposDeTestimonio'
import { Formulario } from '@/components/admin/contenido/Formulario'
import { useDatos } from '@/components/admin/contenido/useDatos'
import { testimonialService } from '@/services/testimonial.service'

export default function EditarTestimonioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const cargar = useCallback(
    (token: string) => Promise.all([testimonialService.get(id, token), testimonialService.options(token)]),
    [id],
  )
  const { datos, falla, token } = useDatos(cargar)

  return (
    <div>
      <PageHeader title="Editar testimonio" backHref="/admin/testimonios" backLabel="Volver a testimonios" />
      {falla && <AvisoDeCarga que="los datos del testimonio" status={falla.status} />}
      {!datos && !falla && <Cargando />}
      {datos && (
        <Formulario
          volverA="/admin/testimonios"
          exito="Testimonio actualizado"
          guardar={(form) => testimonialService.update(id, datosDeTestimonio(form), token)}
        >
          {(errores) => <CamposDeTestimonio errores={errores} inicial={datos[0]} opciones={datos[1]} />}
        </Formulario>
      )}
    </div>
  )
}
