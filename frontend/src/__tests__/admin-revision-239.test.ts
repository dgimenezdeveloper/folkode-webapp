import fs from 'node:fs'
import path from 'node:path'

const leer = (archivo: string) => fs.readFileSync(path.join(process.cwd(), 'src', archivo), 'utf8')

describe('listado de proyectos (#239)', () => {
  it('el contenedor de la tabla no recorta el menú de acciones', () => {
    const contenedor = leer('app/admin/proyectos/page.tsx').match(/<div className="(bg-surface rounded-md shadow-card[^"]*)"/)?.[1]

    expect(contenedor).toBeDefined()
    expect(contenedor).not.toContain('overflow-hidden')
  })
})

// `primary`, `primary-600` y `animate-in` no existen en `@theme`: Tailwind no genera nada.
describe('clases definidas en el admin (#239)', () => {
  const archivos = ['app/admin', 'components/admin'].flatMap((carpeta) =>
    (fs.readdirSync(path.join(process.cwd(), 'src', carpeta), { recursive: true }) as string[])
      .filter((nombre) => nombre.endsWith('.tsx'))
      .map((nombre) => `${carpeta}/${nombre}`),
  )

  it.each(archivos)('%s', (archivo) => {
    expect(leer(archivo)).not.toMatch(/[\s:"'`](bg|text|border|ring)-primary\b|\banimate-in\b/)
  })
})

describe('componentes compartidos en las pantallas (#239)', () => {
  it.each(['app/admin/clientes/page.tsx', 'app/admin/finanzas/page.tsx'])('%s usa DataTable', (archivo) => {
    expect(leer(archivo)).toContain('<DataTable')
    expect(leer(archivo)).not.toContain('<table')
  })

  // La usan páginas del servidor y recibe funciones `render`: no puede ser de cliente.
  it('DataTable no es un componente de cliente', () => {
    expect(leer('components/admin/DataTable.tsx')).not.toContain("'use client'")
  })

  it('el formulario de proyecto usa FormField', () => {
    expect(leer('app/admin/proyectos/nuevo/page.tsx')).toContain('<FormField')
  })

  it('el botón de limpiar la búsqueda tiene nombre accesible', () => {
    expect(leer('app/admin/proyectos/ProjectsFilters.tsx')).toContain('aria-label="Limpiar búsqueda"')
  })
})

// `brand-petrol` (#003d5b) solo se lee sobre las tarjetas blancas.
describe('color sobre el fondo oscuro (#239)', () => {
  it.each(['app/admin/clientes/[id]/editar/page.tsx', 'app/admin/finanzas/[id]/editar/page.tsx'])(
    '%s: la carga y el aviso de no encontrado no usan petróleo',
    (archivo) => {
      expect(leer(archivo)).not.toMatch(/animate-spin text-brand-petrol|className="text-brand-petrol hover:underline mt-2/)
    },
  )

  it('el avatar de la cabecera del cliente no usa petróleo', () => {
    const cabecera = leer('app/admin/clientes/[id]/page.tsx').split('bg-white')[0]

    expect(cabecera).not.toContain('brand-petrol')
  })
})
