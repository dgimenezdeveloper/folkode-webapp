import React from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react'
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
const pasar = (ms: number) => act(() => { jest.advanceTimersByTime(ms) })

describe('Toast: ancho en celular (#239)', () => {
  it('deja margen a ambos lados sin desbordar a 360 px', () => {
    montar()
    lanzar('Primero')
    const clases = screen.getByLabelText('Notificaciones').className.split(' ')

    expect(clases).toEqual(expect.arrayContaining(['inset-x-4', 'ml-auto', 'sm:left-auto']))
    expect(clases).not.toContain('w-full')
  })
})

describe('Toast: descarte automático (#239)', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  it('un toast nuevo no reinicia el tiempo de los anteriores', () => {
    montar()
    lanzar('Primero')
    pasar(3000)
    lanzar('Segundo')
    pasar(1100)

    expect(screen.queryByText('Primero', { selector: 'p' })).not.toBeInTheDocument()
    expect(screen.getByText('Segundo', { selector: 'p' })).toBeInTheDocument()
  })

  it('se pausa mientras tiene el foco y sigue al perderlo', () => {
    montar()
    lanzar('Primero')
    const cerrar = screen.getByRole('button', { name: 'Cerrar notificación' })

    act(() => cerrar.focus())
    pasar(10000)
    expect(screen.getByRole('status')).toBeInTheDocument()

    act(() => cerrar.blur())
    pasar(4100)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
