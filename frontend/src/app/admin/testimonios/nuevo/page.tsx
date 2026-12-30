'use client'

import { useSession } from 'next-auth/react'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'
import { PageHeader } from '@/components/admin/PageHeader'
import { Cargando } from '@/components/admin/contenido/Cargando'
import { CamposDeTestimonio, datosDeTestimonio } from '@/components/admin/contenido/CamposDeTestimonio'
import { Formulario } from '@/components/admin/contenido/Formulario'
import { useDatos } from '@/components/admin/contenido/useDatos'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { testimonialService } from '@/services/testimonial.service'

const cargar = (token: string) => testimonialService.options(token)

export default function NuevoTestimonioPage() {
  const { data: session } = useSession()
  const token = getAccessToken(session)
  const { datos: opciones, falla } = useDatos(cargar)

  return (
    <div>
      <PageHeader title="Nuevo testimonio" backHref="/admin/testimonios" backLabel="Volver a testimonios" />
      {falla && <AvisoDeCarga que="los clientes y proyectos" status={falla.status} />}
      {!opciones && !falla && <Cargando />}
      {opciones && (
        <Formulario
          volverA="/admin/testimonios"
          exito="Testimonio creado"
          guardar={(form) => testimonialService.create(datosDeTestimonio(form), token)}
        >
          {(errores) => <CamposDeTestimonio errores={errores} opciones={opciones} />}
        </Formulario>
      )}
    </div>
  )
}
