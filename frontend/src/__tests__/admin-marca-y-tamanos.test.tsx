import { readdirSync, readFileSync, statSync } from 'fs'
import path from 'path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { DataTable } from '@/components/admin/DataTable'
import { FiltrosPlegables } from '@/components/admin/FiltrosPlegables'
import { SelectorDeTipo } from '@/components/admin/SelectorDeTipo'
import { TransactionType } from '@/lib/db/types'

const src = path.join(__dirname, '..')
const archivos = (dir: string): string[] =>
  readdirSync(path.join(src, dir)).flatMap((n) => {
    const ruta = path.join(dir, n)
    return statSync(path.join(src, ruta)).isDirectory() ? archivos(ruta) : [ruta]
  })
const admin = [...archivos('app/admin'), ...archivos('components/admin')].filter((f) => f.endsWith('.tsx'))
const leer = (f: string) => readFileSync(path.join(src, f), 'utf8')

describe('marca y tamaños del admin (#332)', () => {
  it.each(admin)('%s usa los tokens de marca, sin colores fijos ni degradados', (archivo) => {
    expect(leer(archivo)).not.toMatch(/#(86a869|3383b7|5ba4d6|4ade80|c084fc|0f1520|1e2a3a|10182a|060912)\b|gradient/i)
  })

  it.each(admin)('%s no usa texto de menos de 12 px', (archivo) => {
    expect(leer(archivo)).not.toMatch(/text-\[(\d|1[01])px\]/)
  })

  it('las listas nativas respetan el tema oscuro y los campos miden 16 px en el celular', () => {
    const css = leer('app/globals.css')
    expect(css).toMatch(/color-scheme: dark;/)
    expect(css).toMatch(/\.campo \{[^}]*font-size: 1rem;/)
  })

  it('las listas desplegables del panel las dibuja la página, con el verde de marca', () => {
    const css = leer('app/globals.css')
    expect(css).toMatch(/\[data-panel\] select::picker\(select\) \{\s*appearance: base-select;/)
    expect(css).toMatch(/\[data-panel\] option:checked \{[^}]*background-color: var\(--color-brand-moss\);/)
    expect(leer('app/admin/Panel.tsx')).toContain('data-panel')
  })

  it('la lista abierta no se sale de la pantalla con nombres largos', () => {
    const css = leer('app/globals.css')
    expect(css).toMatch(/select::picker\(select\) \{[^}]*max-width: calc\(100vw - 1rem\);/)
    expect(css).toMatch(/\[data-panel\] option \{[^}]*overflow-wrap: anywhere;/)
  })

  it.each(['app/admin/proyectos/page.tsx', 'app/admin/proyectos/[id]/page.tsx'])(
    '%s usa el mismo título y margen que las demás pantallas',
    (ruta) => {
      expect(leer(ruta)).toContain('<h1 className="text-xl sm:text-2xl ')
      expect(leer(ruta)).not.toContain('<section className="p-4')
    },
  )

  it('la tabla con tarjetas repite cada dato con su encabezado, para el celular', () => {
    render(
      <DataTable
        caption="Clientes"
        tarjetas
        data={[{ id: '1', nombre: 'Ana', correo: 'ana@acme.test' }]}
        keyExtractor={(x) => x.id}
        columns={[
          { key: 'nombre', header: 'Nombre' },
          { key: 'correo', header: 'Correo' },
          { key: 'actions', header: 'Acciones', render: () => <button>Editar</button> },
        ]}
      />,
    )
    const tarjeta = within(screen.getByRole('list', { name: 'Clientes' })).getByRole('listitem')
    expect(tarjeta).toHaveTextContent('Ana')
    expect(tarjeta).toHaveTextContent('Correoana@acme.test')
    expect(within(tarjeta).getByRole('button', { name: 'Editar' })).toBeInTheDocument()
    expect(tarjeta).not.toHaveTextContent('Acciones')
    // `break-words` no achica un hijo flex: un correo largo ensanchaba la pantalla.
    expect(tarjeta).toHaveClass('[overflow-wrap:anywhere]')
    expect(screen.getByRole('table').parentElement).toHaveClass('hidden', 'md:block')
  })

  it('los filtros se pliegan en el celular detrás de «Filtrar», con la cantidad activa', () => {
    render(
      <FiltrosPlegables activos={2}>
        <input aria-label="Buscar" />
      </FiltrosPlegables>,
    )
    const boton = screen.getByRole('button', { name: /filtrar \(2\)/i })
    const panel = screen.getByLabelText('Buscar').parentElement!
    expect(boton.parentElement).toHaveClass('md:hidden')
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(panel).toHaveClass('hidden', 'md:block')

    fireEvent.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'true')
    expect(panel).not.toHaveClass('hidden')
  })

  it('el tipo de transacción son dos opciones en una fila', () => {
    const cambiar = jest.fn()
    render(<SelectorDeTipo valor={TransactionType.INCOME} onChange={cambiar} />)

    expect(screen.getByRole('radio', { name: 'Ingreso' })).toBeChecked()
    fireEvent.click(screen.getByRole('radio', { name: 'Gasto' }))
    expect(cambiar).toHaveBeenCalledWith(TransactionType.EXPENSE)
    expect(screen.getByRole('radiogroup')).toHaveClass('grid-cols-2')
  })
})
