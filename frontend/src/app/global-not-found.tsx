import AvisoNoEncontrado from '@/components/AvisoNoEncontrado'
import Documento from '@/components/Documento'

export { viewport } from '@/components/Documento'

// Direcciones que no resuelve ningún layout (por ejemplo, las que tienen punto y no pasan por el proxy).
export default function NoEncontradaGlobal() {
  return (
    <Documento lang="es">
      <AvisoNoEncontrado />
    </Documento>
  )
}
