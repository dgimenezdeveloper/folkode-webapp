import type { ProjectOption } from '@/services/project.service'

/**
 * Al elegir un proyecto selecciona su cliente (#310). Si el proyecto no tiene, quita solo el que
 * vino de un proyecto. Devuelve ese cliente, o '' si el seleccionado se eligió a mano.
 */
export function completarCliente(
  proyecto: HTMLSelectElement,
  proyectos: ProjectOption[],
  completado: string,
): string {
  const cliente = proyecto.form?.elements.namedItem('clientId') as HTMLSelectElement | null
  if (!cliente) return completado

  const nuevo = proyectos.find((p) => p.id === proyecto.value)?.clientId ?? ''
  if (!nuevo) {
    if (completado && cliente.value === completado) cliente.value = ''
    return ''
  }
  if (cliente.value === nuevo) return completado === nuevo ? nuevo : ''
  cliente.value = nuevo
  return nuevo
}
