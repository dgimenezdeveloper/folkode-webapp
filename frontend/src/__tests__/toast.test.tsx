import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { ToastProvider, useToast } from '@/components/admin/Toast'

function Disparador() {
  const { success } = useToast()
  return (
    <>
      <button onClick={() => success('Primero')}>Primero</button>
      <button onClick={() => success('Segundo')}>Segundo</button>
    </>
  )
}

const montar = () => render(<ToastProvider><Disparador /></ToastProvider>)
const lanzar = (nombre: string) => fireEvent.click(screen.getByRole('button', { name: nombre }))

describe('Toast: ancho en celular (#239)', () => {
  it('deja margen a ambos lados sin desbordar a 360 px', () => {
    montar()
    lanzar('Primero')
    const clases = screen.getByLabelText('Notificaciones').className.split(' ')

    expect(clases).toEqual(expect.arrayContaining(['inset-x-4', 'ml-auto', 'sm:left-auto']))
    expect(clases).not.toContain('w-full')
  })
})
