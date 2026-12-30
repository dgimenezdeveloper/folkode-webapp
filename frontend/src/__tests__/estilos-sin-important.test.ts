/**
 * @jest-environment node
 */
import { readdirSync, readFileSync, statSync } from 'fs'
import path from 'path'

const FRONTEND_SRC = path.resolve(__dirname, '..')

function obtenerArchivosTsx(directorio: string): string[] {
  return readdirSync(directorio).flatMap((nombre) => {
    const rutaCompleta = path.join(directorio, nombre)
    if (statSync(rutaCompleta).isDirectory()) {
      return obtenerArchivosTsx(rutaCompleta)
    }
    return rutaCompleta.endsWith('.tsx') ? [rutaCompleta] : []
  })
}

describe('Saneamiento de especificidad y remoción de !important (#232)', () => {
  const archivosTsx = obtenerArchivosTsx(FRONTEND_SRC)

  it('no contiene bloques <style jsx> en componentes ni secciones', () => {
    const conStyleJsx: string[] = []
    for (const archivo of archivosTsx) {
      const contenido = readFileSync(archivo, 'utf8')
      if (/<style\s+jsx/i.test(contenido)) {
        conStyleJsx.push(path.relative(FRONTEND_SRC, archivo))
      }
    }
    expect(conStyleJsx).toEqual([])
  })

  it('reduce las clases con !important a menos de 20 (Criterio de Aceptación)', () => {
    // Cubre variantes (md:!p-6), cualquier comilla y clases sin número (!bg-transparent).
    const regex = /(^|[\s"'`:])!(-?[a-z]+-[a-z0-9[]|(flex|hidden|block|grid|border|glass)\b)/g
    let totalOcurrencias = 0

    for (const archivo of archivosTsx) {
      const contenido = readFileSync(archivo, 'utf8')
      totalOcurrencias += [...contenido.matchAll(regex)].length
    }

    expect(totalOcurrencias).toBeLessThan(20)
  })

  it('mantiene las cinco cabeceras de la tabla de proyectos en el tamaño de texto del admin (#332)', () => {
    const pagina = readFileSync(path.join(FRONTEND_SRC, 'app', 'admin', 'proyectos', 'page.tsx'), 'utf8')
    const cabeceras = [...pagina.matchAll(/<th className="([^"]*)"/g)].map((m) => m[1])

    expect(cabeceras).toHaveLength(5)
    for (const clases of cabeceras) {
      expect(clases).toContain('text-sm')
      expect(clases).not.toMatch(/(^|\s)text-(base|lg|xl)(\s|$)/)
    }
  })

  it('declara los estilos base de reseteo en @layer base dentro de globals.css', () => {
    const globalsCss = readFileSync(path.join(FRONTEND_SRC, 'app', 'globals.css'), 'utf8')
    const capaBase = globalsCss.match(/@layer\s+base\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''

    expect(capaBase).toContain('box-sizing: border-box')
    expect(capaBase).toMatch(/h1, h2, h3, h4, h5, h6\s*\{[^}]*margin:\s*0;/)
    expect(capaBase).toMatch(/\n\s*p\s*\{[^}]*margin:\s*0;/)
    // Un reseteo de margen o relleno fuera de las capas volvería a ganarle a las utilidades.
    expect(globalsCss.replace(capaBase, '')).not.toMatch(/(^|\n)\s*\*[^{]*\{[^}]*(margin|padding):/)
  })

  it('no deja que la tarjeta de testimonios cambie de relleno al quitar !important', () => {
    const seccion = readFileSync(path.join(FRONTEND_SRC, 'components', 'sections', 'Testimonials.tsx'), 'utf8')

    expect(seccion).not.toMatch(/md:p-16|pt-16/)
  })
})
