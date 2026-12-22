/**
 * @jest-environment node
 */
import { readFileSync } from 'fs'
import path from 'path'

const pagina = readFileSync(path.resolve(__dirname, '../app/admin/proyectos/[id]/page.tsx'), 'utf8')

// Tramo de la página entre dos comentarios, sin las líneas de íconos (van sobre fondo claro).
function tramo(desde: string, hasta: string) {
  const inicio = pagina.indexOf(desde)
  const fin = pagina.indexOf(hasta)
  expect(inicio).toBeGreaterThan(-1)
  expect(fin).toBeGreaterThan(inicio)
  return pagina.slice(inicio, fin).split('\n').filter((linea) => !linea.includes('<Fi')).join('\n')
}

describe('Contraste del detalle de proyecto (#232)', () => {
  it.each([
    ['encabezado, imágenes y descripción', '{/* Header */}', '{/* Technologies */}'],
    ['tarjeta de información', '{/* Project Info */}', '{/* Links */}'],
  ])('no usa texto oscuro sobre fondo oscuro en %s', (_nombre, desde, hasta) => {
    expect(tramo(desde, hasta)).not.toMatch(/text-gray-[4-9]00/)
  })

  it('usa un color de texto definido en las tecnologías, que van sobre fondo blanco', () => {
    expect(tramo('{/* Technologies */}', '{/* Sections */}')).not.toContain('text-primary')
  })

  it('no usa un color sin definir en los enlaces y transacciones de las tarjetas blancas', () => {
    expect(pagina.slice(pagina.indexOf('{/* Links */}'))).not.toContain('text-primary')
  })

  it('deja crecer el rótulo del buscador para que el campo no lo tape', () => {
    const filtros = readFileSync(path.resolve(__dirname, '../app/admin/proyectos/ProjectsFilters.tsx'), 'utf8')

    expect(filtros).toMatch(/min-h-7 text-slate-500">\s*Buscar proyectos/)
  })
})
