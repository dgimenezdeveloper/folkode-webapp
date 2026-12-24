import React from 'react'
import { readdirSync, readFileSync, statSync, existsSync } from 'fs'
import path from 'path'
import { render, screen, fireEvent } from '@testing-library/react'
import ClientsLoading from '@/app/admin/clientes/loading'
import ClientsError from '@/app/admin/clientes/error'
import FinancesLoading from '@/app/admin/finanzas/loading'
import FinancesError from '@/app/admin/finanzas/error'

const mockRefresh = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    refresh: mockRefresh,
  }),
}))

const ADMIN_DIR = path.resolve(__dirname, '../app/admin')

function obtenerArchivosTsx(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = path.join(dir, nombre)
    if (statSync(ruta).isDirectory()) {
      return obtenerArchivosTsx(ruta)
    }
    return ruta.endsWith('.tsx') ? [ruta] : []
  })
}

describe('Unificación de tema oscuro en el panel de administración (#240)', () => {
  const archivosTsx = obtenerArchivosTsx(ADMIN_DIR)

  it('ninguna página o componente de app/admin usa bg-white ni text-gray-900 (Criterio 1)', () => {
    const fallasBgWhite: string[] = []
    const fallasTextGray900: string[] = []

    for (const archivo of archivosTsx) {
      const contenido = readFileSync(archivo, 'utf8')
      const relativo = path.relative(ADMIN_DIR, archivo)

      // Clases utilitarias exactas (se excluyen variantes con opacidad como bg-white/5)
      if (/(?<![\w:-])bg-white(?![\w/-])/.test(contenido)) {
        fallasBgWhite.push(relativo)
      }
      if (/(?<![\w:-])text-gray-900(?![\w/-])/.test(contenido)) {
        fallasTextGray900.push(relativo)
      }
    }

    expect(fallasBgWhite).toEqual([])
    expect(fallasTextGray900).toEqual([])
  })

  it('no usa text-gray-500 o más oscuro para texto legible sobre fondos oscuros (Criterio 2)', () => {
    const fallasContraste: { archivo: string; linea: string }[] = []

    for (const archivo of archivosTsx) {
      const lineas = readFileSync(archivo, 'utf8').split('\n')
      const relativo = path.relative(ADMIN_DIR, archivo)

      lineas.forEach((linea, num) => {
        if (linea.trim().startsWith('//') || linea.trim().startsWith('/*')) return
        if (/(?<![\w:-])text-(gray|slate)-(500|600|700|800)(?![\w/-])/.test(linea)) {
          fallasContraste.push({ archivo: `${relativo}:${num + 1}`, linea: linea.trim() })
        }
      })
    }

    expect(fallasContraste).toEqual([])
  })

  it('existen loading.tsx y error.tsx en clientes y finanzas (Criterio 3)', () => {
    expect(existsSync(path.join(ADMIN_DIR, 'clientes/loading.tsx'))).toBe(true)
    expect(existsSync(path.join(ADMIN_DIR, 'clientes/error.tsx'))).toBe(true)
    expect(existsSync(path.join(ADMIN_DIR, 'finanzas/loading.tsx'))).toBe(true)
    expect(existsSync(path.join(ADMIN_DIR, 'finanzas/error.tsx'))).toBe(true)
  })
})

describe('Componentes loading.tsx y error.tsx de clientes y finanzas (#240)', () => {
  beforeEach(() => {
    mockRefresh.mockClear()
  })

  it('ClientsLoading renderiza skeletons con clases de tema oscuro', () => {
    const { container } = render(<ClientsLoading />)
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0)
    expect(container.innerHTML).not.toContain('bg-white')
    expect(container.innerHTML).not.toContain('bg-gray-200')
  })

  it('ClientsError renderiza mensaje accesible y botón de reintento', () => {
    const reset = jest.fn()
    render(<ClientsError error={new Error('Fallo de conexión')} reset={reset} />)

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/error al cargar clientes/i)).toBeInTheDocument()
    expect(screen.getByText(/detalles: fallo de conexión/i)).toBeInTheDocument()

    const botonReintentar = screen.getByRole('button', { name: /intentar nuevamente/i })
    expect(botonReintentar).toHaveClass('btn', 'btn-primary')
    fireEvent.click(botonReintentar)
    expect(reset).toHaveBeenCalledTimes(1)
    expect(mockRefresh).toHaveBeenCalledTimes(1)
  })

  it('FinancesLoading renderiza skeletons para tarjetas y filtros en tema oscuro', () => {
    const { container } = render(<FinancesLoading />)
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0)
    expect(container.innerHTML).not.toContain('bg-white')
    expect(container.innerHTML).not.toContain('bg-gray-200')
  })

  it('FinancesError renderiza alerta accesible con reintento', () => {
    const reset = jest.fn()
    render(<FinancesError error={new Error('Error en API stats')} reset={reset} />)

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/error al cargar finanzas/i)).toBeInTheDocument()
    expect(screen.getByText(/detalles: error en api stats/i)).toBeInTheDocument()

    const botonReintentar = screen.getByRole('button', { name: /intentar nuevamente/i })
    expect(botonReintentar).toHaveClass('btn', 'btn-primary')
    fireEvent.click(botonReintentar)
    expect(reset).toHaveBeenCalledTimes(1)
    expect(mockRefresh).toHaveBeenCalledTimes(1)
  })
})