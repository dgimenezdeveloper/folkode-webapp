import { render, screen } from '@testing-library/react'
import { QuickActions, QUICK_ACTIONS } from '@/components/admin/QuickActions'

function luminancia(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contraste(a: string, b: string) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

describe('acciones rápidas del panel [#125]', () => {
  it('son enlaces con nombre accesible y rutas del admin', () => {
    render(<QuickActions role="ADMIN" />)
    const enlaces = screen.getAllByRole('link')
    expect(enlaces.map((e) => e.getAttribute('href'))).toEqual([
      '/admin/proyectos/nuevo',
      '/admin/clientes/nuevo',
      '/admin/finanzas/nueva',
      '/admin/mensajes',
    ])
    expect(screen.getByRole('link', { name: 'Nuevo Proyecto' })).toBeInTheDocument()
  })

  it('tienen foco visible y feedback en hover, foco y pulsado', () => {
    render(<QuickActions role="ADMIN" />)
    for (const enlace of screen.getAllByRole('link')) {
      const clases = enlace.className
      expect(clases).toMatch(/focus-visible:outline-2/)
      expect(clases).toMatch(/focus-visible:outline-\[#86A869\]/)
      expect(clases).toMatch(/hover:/)
      expect(clases).toMatch(/active:/)
      expect(enlace.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    }
  })

  it('los íconos tienen contraste de al menos 3:1 sobre su fondo', () => {
    for (const a of QUICK_ACTIONS) {
      expect(contraste(a.iconColor, '#1e2a3a')).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('espaciado y jerarquía visual [#123]', () => {
  it('el título usa tipografía display, peso bold y mayor separación con las acciones', () => {
    render(<QuickActions role="ADMIN" />)
    const titulo = screen.getByRole('heading', { level: 3, name: 'Acciones Rápidas' })
    expect(titulo).toHaveClass('font-display', 'font-bold')
    expect(titulo.className).toMatch(/text-(lg|xl)/)
    expect(titulo.className).toMatch(/mb-(6|8)/)
  })

  it('la cuadrícula mejora la separación entre las acciones rápidas', () => {
    const { container } = render(<QuickActions role="ADMIN" />)
    const grilla = container.querySelector('.grid')
    expect(grilla?.className).toMatch(/gap-(4|5|6)/)
  })

  it('las etiquetas de los botones tienen peso bold y tamaño legible para mayor claridad', () => {
    render(<QuickActions role="ADMIN" />)
    for (const a of QUICK_ACTIONS) {
      const etiqueta = screen.getByText(a.label)
      expect(etiqueta).toHaveClass('font-bold')
      expect(etiqueta.className).toMatch(/text-(sm|base)/)
    }
  })
})