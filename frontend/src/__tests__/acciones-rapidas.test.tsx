import { render, screen } from '@testing-library/react'
import { QuickActions, QUICK_ACTIONS } from '@/components/admin/QuickActions'
import { puedeVerRutaAdmin } from '@/lib/auth/permisos'

jest.mock('@/lib/auth/permisos', () => {
  const real = jest.requireActual('@/lib/auth/permisos')
  return { ...real, puedeVerRutaAdmin: jest.fn(real.puedeVerRutaAdmin) }
})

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
      expect(clases).toMatch(/focus-visible:outline-brand-moss/)
      expect(clases).toMatch(/hover:/)
      expect(clases).toMatch(/active:/)
      expect(enlace.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    }
  })

  it('los íconos usan el verde de marca, con contraste de al menos 3:1 sobre su fondo', () => {
    render(<QuickActions role="ADMIN" />)
    for (const enlace of screen.getAllByRole('link')) {
      expect(enlace.querySelector('svg')).toHaveClass('text-brand-moss')
    }
    // --color-brand-moss sobre --color-surface-elevated
    expect(contraste('#a3b18a', '#161f30')).toBeGreaterThanOrEqual(3)
  })
})

describe('permisos de las acciones rápidas [#222]', () => {
  it('las acciones visibles salen de la matriz central de permisos', () => {
    const mock = jest.mocked(puedeVerRutaAdmin)
    const real = mock.getMockImplementation()!
    mock.mockImplementation((ruta) => ruta !== '/admin/clientes/nuevo')
    render(<QuickActions role="ADMIN" />)
    expect(screen.queryByRole('link', { name: 'Nuevo Cliente' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(3)
    mock.mockImplementation(real)
  })
})

describe('espaciado y jerarquía visual [#123]', () => {
  it('el título usa tipografía display, peso bold y mayor separación con las acciones', () => {
    render(<QuickActions role="ADMIN" />)
    const titulo = screen.getByRole('heading', { level: 3, name: 'Acciones Rápidas' })
    expect(titulo).toHaveClass('font-display', 'font-bold', 'text-base', 'mb-3')
  })

  it('la cuadrícula mejora la separación entre las acciones rápidas', () => {
    const { container } = render(<QuickActions role="ADMIN" />)
    const grilla = container.querySelector('.grid')
    expect(grilla).toHaveClass('grid-cols-2', 'lg:grid-cols-4', 'gap-3')
  })

  it('las etiquetas de los botones tienen peso bold y tamaño legible para mayor claridad', () => {
    render(<QuickActions role="ADMIN" />)
    for (const a of QUICK_ACTIONS) {
      const etiqueta = screen.getByText(a.label)
      expect(etiqueta).toHaveClass('font-bold', 'text-sm')
    }
  })
})

describe('adaptación responsiva y prevención de desbordes [#124]', () => {
  it('el contenedor ajusta el relleno en pantallas móviles (p-4 sm:p-6 md:p-8)', () => {
    const { container } = render(<QuickActions role="ADMIN" />)
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper).toHaveClass('p-4', 'sm:p-6', 'md:p-8')
  })

  it('cada botón cuenta con min-w-0 y etiqueta con break-words para evitar desbordes en 360 px', () => {
    render(<QuickActions role="ADMIN" />)
    const enlaces = screen.getAllByRole('link')
    for (const enlace of enlaces) {
      expect(enlace).toHaveClass('min-w-0')
      const etiqueta = enlace.querySelector('span')
      expect(etiqueta).toHaveClass('break-words', 'w-full')
    }
  })

  it('los contenedores de íconos no se comprimen en pantallas estrechas', () => {
    const { container } = render(<QuickActions role="ADMIN" />)
    const cajasDeIconos = container.querySelectorAll('.shrink-0')
    expect(cajasDeIconos.length).toBeGreaterThanOrEqual(4)
  })
})