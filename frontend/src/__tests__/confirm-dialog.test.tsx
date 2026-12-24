import React, { useState } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'

const nada = () => {}

function dialogo(props: Partial<React.ComponentProps<typeof ConfirmDialog>> = {}) {
  return (
    <ConfirmDialog isOpen onClose={nada} onConfirm={nada} title="Eliminar" description="¿Seguro?" {...props} />
  )
}

// Reproduce cómo lo usan los botones de borrado: `onClose` es una función nueva en cada render.
function ConDisparador({ isLoading = false, vuelta = 0 }: { isLoading?: boolean; vuelta?: number }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div>
      <button onClick={() => setAbierto(true)}>Abrir {vuelta}</button>
      <input aria-label="Otro campo" />
      {dialogo({ isOpen: abierto, onClose: () => setAbierto(false), isLoading })}
    </div>
  )
}

const boton = (name: string | RegExp) => screen.getByRole('button', { name })
const abrir = () => {
  boton(/^abrir/i).focus()
  fireEvent.click(boton(/^abrir/i))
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

describe('ConfirmDialog: manejo del foco (#239)', () => {
  it('Tab y Shift+Tab no salen del diálogo', () => {
    render(dialogo())

    boton('Eliminar').focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(boton('Cerrar diálogo')).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(boton('Eliminar')).toHaveFocus()
  })

  it('devuelve el foco al disparador al cerrar, aunque haya pasado por el estado de carga', () => {
    const { rerender } = render(<ConDisparador />)
    abrir()
    expect(boton('Cancelar')).toHaveFocus()

    rerender(<ConDisparador isLoading />)
    rerender(<ConDisparador />)
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(boton(/^abrir/i)).toHaveFocus()
  })

  it('mientras carga, el foco queda en el diálogo y Tab no escapa', () => {
    const { rerender } = render(<ConDisparador />)
    abrir()
    rerender(<ConDisparador isLoading />)

    expect(screen.getByRole('alertdialog')).toHaveFocus()
    // `fireEvent` devuelve false cuando el evento se canceló.
    expect(fireEvent.keyDown(document, { key: 'Tab' })).toBe(false)
  })

  it('cerrado, un render del padre no le roba el foco a otro campo', () => {
    const { rerender } = render(<ConDisparador />)
    abrir()
    fireEvent.click(boton('Cancelar'))
    screen.getByLabelText('Otro campo').focus()

    rerender(<ConDisparador vuelta={1} />)

    expect(screen.getByLabelText('Otro campo')).toHaveFocus()
  })
})
