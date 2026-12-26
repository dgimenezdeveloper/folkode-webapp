import type { ProjectOption } from '@/services/project.service'

/**
 * Al elegir un proyecto selecciona su cliente (#310). Si el proyecto no tiene, quita solo el que
 * se había completado así. Devuelve el cliente completado.
 */
export function completarCliente(
  proyecto: HTMLSelectElement,
  proyectos: ProjectOption[],
  completado: string,
): string {
  const cliente = proyecto.form?.elements.namedItem('clientId') as HTMLSelectElement | null
  if (!cliente) return completado

  const nuevo = proyectos.find((p) => p.id === proyecto.value)?.clientId ?? ''
  if (nuevo) cliente.value = nuevo
  else if (completado && cliente.value === completado) cliente.value = ''
  return nuevo
}
