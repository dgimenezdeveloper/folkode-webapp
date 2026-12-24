import React from 'react'
import { render, screen } from '@testing-library/react'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'

const nada = () => {}
const boton = (name: string) => screen.getByRole('button', { name })

function dialogo(props: Partial<React.ComponentProps<typeof ConfirmDialog>> = {}) {
  return (
    <ConfirmDialog isOpen onClose={nada} onConfirm={nada} title="Eliminar" description="¿Seguro?" {...props} />
  )
}

describe('ConfirmDialog: contraste y foco visible (#239)', () => {
  it('el botón destructivo usa texto oscuro y muestra el foco', () => {
    render(dialogo())
    const clases = boton('Eliminar').className.split(' ')

    expect(clases).toContain('text-text-inverse')
    expect(clases).not.toContain('text-white')
    expect(clases).toContain('focus-visible:ring-2')
  })

  it('el botón de cerrar muestra el foco', () => {
    render(dialogo())
    expect(boton('Cerrar diálogo').className).toContain('focus-visible:outline-2')
  })
})
