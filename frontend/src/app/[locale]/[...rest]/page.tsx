import { notFound } from 'next/navigation'

// Una dirección que no existe muestra el 404 en el idioma de la dirección.
export default function RutaDesconocida() {
  notFound()
}
