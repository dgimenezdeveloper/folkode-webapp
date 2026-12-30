'use client'

import { useState } from 'react'
import type { TestimonialAdmin, TestimonialDatos, TestimonialOpciones } from '@/lib/db/contenido'
import { Campo, Casilla, claseDeCampo, type Errores } from './Formulario'

export function datosDeTestimonio(form: FormData): TestimonialDatos {
  return {
    clientId: String(form.get('clientId') ?? ''),
    projectId: String(form.get('projectId') ?? '') || null,
    content: String(form.get('content') ?? ''),
    rating: Number(form.get('rating')),
    order: Number(form.get('order')),
    featured: form.has('featured'),
    active: form.has('active'),
  }
}

export function CamposDeTestimonio({ errores, opciones, inicial }: {
  errores: Errores
  opciones: TestimonialOpciones
  inicial?: TestimonialAdmin
}) {
  const [clientId, setClientId] = useState(inicial?.clientId ?? '')
  const [projectId, setProjectId] = useState(inicial?.projectId ?? '')
  // Solo los proyectos del cliente elegido, o los que no tienen cliente. El ya guardado se muestra
  // aunque haya cambiado de cliente, para que la API lo avise en vez de quitarlo sin decir nada.
  const proyectos = opciones.projects.filter(
    (p) => !p.clientId || p.clientId === clientId || p.id === projectId,
  )

  return (
    <>
      <Campo nombre="clientId" etiqueta="Cliente *" errores={errores}>
        <select
          id="clientId" name="clientId" required value={clientId} {...errores.fieldProps('clientId')}
          onChange={(e) => {
            setClientId(e.target.value)
            setProjectId('')
          }}
          className={claseDeCampo}
        >
          <option value="">Elegí un cliente</option>
          {opciones.clients.map((c) => (
            <option key={c.id} value={c.id}>{c.company ? `${c.name} (${c.company})` : c.name}</option>
          ))}
        </select>
      </Campo>
      <Campo nombre="projectId" etiqueta="Proyecto" errores={errores}>
        <select
          id="projectId" name="projectId" value={projectId} {...errores.fieldProps('projectId')}
          onChange={(e) => setProjectId(e.target.value)} className={claseDeCampo}
        >
          <option value="">Sin proyecto</option>
          {proyectos.map((p) => (
            <option key={p.id} value={p.id}>{p.title}</option>
          ))}
        </select>
      </Campo>
      <Campo nombre="content" etiqueta="Testimonio *" errores={errores}>
        <textarea
          id="content" name="content" required rows={5} defaultValue={inicial?.content}
          {...errores.fieldProps('content')} className={claseDeCampo}
        />
      </Campo>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Campo nombre="rating" etiqueta="Puntuación" errores={errores}>
          <select id="rating" name="rating" defaultValue={inicial?.rating ?? 5} {...errores.fieldProps('rating')} className={claseDeCampo}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{n} de 5</option>
            ))}
          </select>
        </Campo>
        <Campo nombre="order" etiqueta="Orden (el menor va primero)" errores={errores}>
          <input id="order" name="order" type="number" min={0} max={9999} inputMode="numeric"
            defaultValue={inicial?.order ?? 0} {...errores.fieldProps('order')} className={claseDeCampo} />
        </Campo>
      </div>
      <Casilla nombre="featured" etiqueta="Destacado" marcada={inicial?.featured ?? false} />
      <Casilla nombre="active" etiqueta="Visible en el sitio" marcada={inicial?.active ?? true} />
    </>
  )
}
