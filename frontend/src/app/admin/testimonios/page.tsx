'use client'

import { MessageSquareQuote } from 'lucide-react'
import { ListaDeContenido } from '@/components/admin/contenido/ListaDeContenido'
import { testimonialService } from '@/services/testimonial.service'

const cargar = (token: string) => testimonialService.list(token)
const cambiarActivo = (id: string, active: boolean, token: string) =>
  testimonialService.update(id, { active }, token)

export default function TestimoniosPage() {
  return (
    <ListaDeContenido
      titulo="Testimonios"
      descripcion="Lo que dicen los clientes de Folkode"
      base="/admin/testimonios"
      nuevo="Nuevo testimonio"
      que="los testimonios"
      vacio="Todavía no hay testimonios"
      icono={MessageSquareQuote}
      cargar={cargar}
      cambiarActivo={cambiarActivo}
      nombrar={(t) => `testimonio de ${t.client.name}`}
      mostrar={(t) => (
        <>
          <p className="font-medium text-text-primary m-0">
            {t.client.name}
            {t.client.company && <span className="text-text-secondary"> · {t.client.company}</span>}
          </p>
          <p className="text-text-primary m-0 mt-1 line-clamp-3">{t.content}</p>
          <p className="text-sm text-text-secondary m-0 mt-1">
            {t.rating} de 5{t.project && ` · ${t.project.title}`}{t.featured && ' · Destacado'}
          </p>
        </>
      )}
    />
  )
}
