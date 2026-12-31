import { fireEvent, render, screen } from '@testing-library/react'
import { ActividadReciente } from '@/components/admin/ActividadReciente'

const montar = () => render(<ActividadReciente proyectos={<p>lista de proyectos</p>} transacciones={<p>lista de transacciones</p>} />)
const pestana = (nombre: string) => screen.getByRole('tab', { name: nombre })
const panel = (texto: string) => screen.getByText(texto).closest('[role="tabpanel"]')!

describe('actividad reciente en el celular (#124)', () => {
  it('muestra proyectos y deja transacciones en la otra pestaña, solo en pantallas chicas', () => {
    montar()
    expect(pestana('Proyectos')).toHaveAttribute('aria-selected', 'true')
    expect(panel('lista de proyectos')).not.toHaveClass('max-md:hidden')
    expect(panel('lista de transacciones')).toHaveClass('max-md:hidden')
    expect(screen.getByRole('tablist')).toHaveClass('md:hidden')
  })

  it('al tocar la otra pestaña la muestra', () => {
    montar()
    fireEvent.click(pestana('Transacciones'))
    expect(pestana('Transacciones')).toHaveAttribute('aria-selected', 'true')
    expect(panel('lista de transacciones')).not.toHaveClass('max-md:hidden')
    expect(panel('lista de proyectos')).toHaveClass('max-md:hidden')
  })

  it('se recorre con las flechas y solo la activa entra en el orden de tabulación', () => {
    montar()
    fireEvent.keyDown(pestana('Proyectos'), { key: 'ArrowRight' })
    expect(pestana('Transacciones')).toHaveFocus()
    expect(pestana('Transacciones')).toHaveAttribute('tabindex', '0')
    expect(pestana('Proyectos')).toHaveAttribute('tabindex', '-1')
    fireEvent.keyDown(pestana('Transacciones'), { key: 'ArrowLeft' })
    expect(pestana('Proyectos')).toHaveFocus()
  })
})
