'use client'

import { UsersRound } from 'lucide-react'
import { ListaDeContenido } from '@/components/admin/contenido/ListaDeContenido'
import { teamService } from '@/services/team.service'

const cargar = (token: string) => teamService.list(token)
const cambiarActivo = (id: string, active: boolean, token: string) => teamService.update(id, { active }, token)

export default function EquipoPage() {
  return (
    <ListaDeContenido
      titulo="Equipo"
      descripcion="Las personas que se muestran en el sitio"
      base="/admin/equipo"
      nuevo="Nuevo miembro"
      que="los miembros del equipo"
      vacio="Todavía no hay miembros del equipo"
      icono={UsersRound}
      cargar={cargar}
      cambiarActivo={cambiarActivo}
      nombrar={(m) => m.name}
      mostrar={(m) => (
        <>
          <p className="font-medium text-text-primary m-0">{m.name}</p>
          <p className="text-sm text-text-secondary m-0">{m.role}</p>
        </>
      )}
    />
  )
}
