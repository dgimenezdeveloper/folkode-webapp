import { notFound } from 'next/navigation'

// Una dirección del panel que no existe muestra el 404 del panel.
export default function RutaDesconocida() {
  notFound()
}
