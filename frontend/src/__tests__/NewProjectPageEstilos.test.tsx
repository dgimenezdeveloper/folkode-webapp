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
})
