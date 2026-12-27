// Estilos de la vista de creación de proyectos (#174): tokens del sistema visual (#231),
// contraste AA sobre fondos oscuros y botones de solo ícono con nombre accesible.
import React from 'react'
import { readFileSync } from 'fs'
import path from 'path'
import { render, screen, fireEvent } from '@testing-library/react'
import NewProjectPage from '@/app/admin/proyectos/nuevo/page'
import { clientService } from '@/services/client.service'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}))

jest.mock('next/link', () => {
  return function MockLink({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    )
  }
})

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { accessToken: 't' }, status: 'authenticated' }),
}))

jest.mock('@/services/client.service', () => ({
  clientService: { getClients: jest.fn() },
}))

jest.mock('@/services/project.service', () => ({
  projectService: { createProject: jest.fn() },
}))

const fuente = readFileSync(
  path.join(__dirname, '../app/admin/proyectos/nuevo/page.tsx'),
  'utf8',
)

describe('Estilos de Nuevo Proyecto (#174)', () => {
  beforeEach(() => {
    ;(clientService.getClients as jest.Mock).mockResolvedValue([])
  })

  it('no usa colores hexadecimales sueltos', () => {
    expect(fuente.match(/\[#[0-9a-fA-F]{3,8}\]/g) ?? []).toEqual([])
  })

  it.each([
    'text-gray-400',
    'text-gray-500',
    'text-gray-600',
    'text-gray-700',
    'border-gray-300',
    'border-gray-700',
    'bg-white',
    'bg-gray-800',
    'bg-gray-900',
    'text-red-500',
    'text-red-600',
    'bg-red-50',
  ])('no usa %s (poco contraste o paleta fuera del sistema)', (clase) => {
    expect(fuente).not.toMatch(new RegExp(`(?<![\\w-])${clase}(?![\\w-])`))
  })

  it('las etiquetas de los campos usan el texto secundario del sistema', () => {
    render(<NewProjectPage />)
    expect(screen.getByText(/título del proyecto/i).closest('label')).toHaveClass(
      'text-text-secondary',
    )
  })

  it('el título de la página usa la tipografía display', () => {
    render(<NewProjectPage />)
    expect(
      screen.getByRole('heading', { level: 1, name: /nuevo proyecto/i }),
    ).toHaveClass('font-display')
  })

  it('el botón principal usa el estilo de acción primaria de la marca', () => {
    render(<NewProjectPage />)
    const boton = screen.getByRole('button', { name: /crear proyecto/i })
    expect(boton).toHaveClass('btn', 'btn-primary')
  })

  it('todo botón, también los de solo ícono, tiene nombre accesible', () => {
    render(<NewProjectPage />)
    fireEvent.click(screen.getByRole('button', { name: /agregar otra imagen/i }))
    fireEvent.click(screen.getByRole('button', { name: /añadir sección/i }))
    fireEvent.change(screen.getByPlaceholderText(/agregar tecnología/i), {
      target: { value: 'Rust' },
    })
    fireEvent.keyDown(screen.getByPlaceholderText(/agregar tecnología/i), {
      key: 'Enter',
    })
    fireEvent.click(screen.getAllByRole('button', { name: /agregar imagen a la/i })[0])

    const botones = screen.getAllByRole('button')
    expect(botones.length).toBeGreaterThan(8)
    for (const boton of botones) expect(boton).toHaveAccessibleName()
    expect(screen.getByRole('button', { name: /quitar la tecnología rust/i })).toBeInTheDocument()
  })

  it('el enlace de solo ícono para volver tiene nombre accesible', () => {
    render(<NewProjectPage />)
    expect(screen.getByRole('link', { name: /volver a proyectos/i })).toHaveAttribute(
      'href',
      '/admin/proyectos',
    )
  })

  // [RV297-B1] Tailwind v4 solo genera utilidades de los tokens de @theme: `primary` vive en :root.
  it('no usa utilidades *-primary que Tailwind no genera (usar brand-moss)', () => {
    expect(fuente).not.toMatch(/(?<![\w-])(?:[\w:-]*:)?(?:border|bg|text|ring)-primary(?![\w-])/)
  })

  it('los dos textarea usan los mismos tokens que el resto de los campos', () => {
    render(<NewProjectPage />)
    const areas = screen.getAllByRole('textbox').filter((e) => e.tagName === 'TEXTAREA')
    expect(areas).toHaveLength(2)
    for (const area of areas) {
      expect(area).toHaveClass('bg-canvas', 'text-text-primary', 'border-border-default')
      expect(area).not.toHaveClass('focus:outline-none', 'bg-surface')
    }
  })

  // [RV297-I1]
  it('el desplegable de tecnologías va elevado y anclado a su contenedor', () => {
    render(<NewProjectPage />)
    const entrada = screen.getByPlaceholderText(/agregar tecnología/i)
    fireEvent.change(entrada, { target: { value: 'Rea' } })
    const lista = screen.getByRole('listbox')
    expect(lista).toHaveClass('bg-surface-elevated', 'shadow-elevated', 'z-10')
    expect(lista.parentElement).toHaveClass('relative')
  })

  it('el ícono del título de cada sección no está sobredimensionado', () => {
    render(<NewProjectPage />)
    const icono = screen.getByRole('heading', { name: /sección 1/i }).querySelector('svg')
    expect(icono).toHaveClass('w-5', 'h-5')
  })

  // [RV297-I2]
  it('los campos de imágenes y secciones tienen etiqueta accesible', () => {
    render(<NewProjectPage />)
    expect(screen.getByRole('textbox', { name: 'URL de imagen 1' })).toBeInTheDocument()
    expect(screen.getByLabelText('Título de la sección')).toBeInTheDocument()
    expect(screen.getByLabelText('Descripción', { selector: 'textarea#section-0-description' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /agregar imagen a la/i }))
    expect(
      screen.getByRole('textbox', { name: 'URL de imagen 1 de la sección 1' }),
    ).toBeInTheDocument()
  })

  it('con dos secciones, los id de los campos no se repiten', () => {
    render(<NewProjectPage />)
    const añadir = screen.getByRole('button', { name: /añadir sección/i })
    fireEvent.click(añadir)
    fireEvent.click(añadir)
    const ids = Array.from(document.querySelectorAll('[id]')).map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  // [RV297-M1] y [RV297-M3]
  it('las etiquetas no mezclan colores de texto ni las opciones fuerzan un tamaño', () => {
    expect(fuente).not.toMatch(/<label[^>]*text-text-secondary[^>]*text-brand-moss/)
    expect(fuente).not.toMatch(/!text-xl/)
  })

  it('el checkbox de destacado usa accent-brand-moss', () => {
    render(<NewProjectPage />)
    expect(screen.getByLabelText(/proyecto destacado/i)).toHaveClass('accent-brand-moss')
  })

  it('no usa el prefijo ! (los estilos base están en @layer base)', () => {
    expect(fuente).not.toMatch(/["`\s]!(?:p|m|w|h|text|space|font|gap|flex)[a-z]*-?[\w.\[\]/:-]*/)
  })
})
