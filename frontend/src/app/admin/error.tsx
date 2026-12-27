'use client'

import AvisoDeError from '@/components/AvisoDeError'

// El panel ya tiene su <main>.
export default function ErrorDelPanel(props: { error: Error; reset: () => void }) {
  return <AvisoDeError {...props} contenedor="div" />
}
