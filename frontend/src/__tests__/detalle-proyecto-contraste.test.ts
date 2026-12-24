/**
 * @jest-environment node
 */
import { readFileSync } from 'fs'
import path from 'path'

const pagina = readFileSync(path.resolve(__dirname, '../app/admin/proyectos/[id]/page.tsx'), 'utf8')

// Tramo de la página entre dos comentarios, sin las líneas de íconos.
function tramo(desde: string, hasta: string) {
  const inicio = pagina.indexOf(desde)
  const fin = pagina.indexOf(hasta)
  expect(inicio).toBeGreaterThan(-1)
  expect(fin).toBeGreaterThan(inicio)
  return pagina.slice(inicio, fin).split('\n').filter((linea) => !linea.includes('<Fi')).join('\n')
}

// `text-primary` no existe en el tema; `text-text-primary` sí.
const SIN_DEFINIR = /(?<![\w-])text-primary/

describe('Contraste del detalle de proyecto (#232, #240)', () => {
  it.each([
    ['encabezado, imágenes y descripción', '{/* Header */}', '{/* Technologies */}'],
    ['tarjeta de información', '{/* Project Info */}', '{/* Links */}'],
  ])('no usa texto oscuro sobre fondo oscuro en %s', (_nombre, desde, hasta) => {
    expect(tramo(desde, hasta)).not.toMatch(/text-gray-[4-9]00/)
  })

  it('no usa tarjetas con fondo blanco bg-white (#240)', () => {
    expect(pagina).not.toContain('bg-white')
    expect(pagina).not.toContain('text-gray-900')
  })

  it('usa un color de texto definido en las tecnologías', () => {
    expect(tramo('{/* Technologies */}', '{/* Sections */}')).not.toMatch(SIN_DEFINIR)
  })

  it('no usa un color sin definir en los enlaces y transacciones', () => {
    expect(pagina.slice(pagina.indexOf('{/* Links */}'))).not.toMatch(SIN_DEFINIR)
  })

  it('deja crecer el rótulo del buscador para que el campo no lo tape', () => {
    const filtros = readFileSync(path.resolve(__dirname, '../app/admin/proyectos/ProjectsFilters.tsx'), 'utf8')

    expect(filtros).toMatch(/min-h-7 text-gray-300">\s*Buscar proyectos/)
  })
})

describe('Contraste de las pantallas oscuras cuyas clases cambió el PR (#232, #240)', () => {
  it.each([
    'page.tsx',
    'proyectos/page.tsx',
    'proyectos/ProjectsFilters.tsx',
    'proyectos/error.tsx',
  ])('admin/%s no usa texto oscuro ni fondos claros al pasar el puntero', (archivo) => {
    const texto = readFileSync(path.resolve(__dirname, '../app/admin', archivo), 'utf8')
      .split('\n')
      // Los íconos piden 3:1, no 4.5:1.
      .filter((linea) => !/<Fi|<DeleteProjectButton|p-2 text-gray-500/.test(linea))
      .join('\n')

    expect(texto).not.toMatch(/(?<![\w:-])text-(gray|slate)-(400|500|600|900)/)
    expect(texto).not.toContain('hover:bg-gray-100')
  })
})
