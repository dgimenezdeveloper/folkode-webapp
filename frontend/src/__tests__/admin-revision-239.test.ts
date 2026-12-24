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
