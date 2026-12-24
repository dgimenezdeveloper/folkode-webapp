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
