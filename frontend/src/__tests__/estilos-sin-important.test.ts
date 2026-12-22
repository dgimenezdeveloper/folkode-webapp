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

  it('reduce las clases con !important numérico a menos de 20 (Criterio de Aceptación)', () => {
    const regex = /(^|[ "`])!([a-z-]+[0-9])/g
    let totalOcurrencias = 0

    for (const archivo of archivosTsx) {
      const contenido = readFileSync(archivo, 'utf8')
      const matches = [...contenido.matchAll(regex)]
      totalOcurrencias += matches.length
    }

    expect(totalOcurrencias).toBeLessThan(20)
  })

  it('mantiene las cinco cabeceras de la tabla de proyectos en 1.2rem', () => {
    const pagina = readFileSync(path.join(FRONTEND_SRC, 'app', 'admin', 'proyectos', 'page.tsx'), 'utf8')
    const cabeceras = [...pagina.matchAll(/<th className="([^"]*)"/g)].map((m) => m[1])

    expect(cabeceras).toHaveLength(5)
    for (const clases of cabeceras) {
      expect(clases).toContain('text-[1.2rem]')
      expect(clases).not.toMatch(/(^|\s)text-(sm|base|lg|xl)(\s|$)/)
    }
  })

  it('declara los estilos base de reseteo en @layer base dentro de globals.css', () => {
    const globalsCss = readFileSync(path.join(FRONTEND_SRC, 'app', 'globals.css'), 'utf8')
    const matchLayerBase = globalsCss.match(/@layer\s+base\s*\{([\s\S]*?)\n\}/)

    expect(matchLayerBase).not.toBeNull()
    const contenidoLayer = matchLayerBase![1]

    expect(contenidoLayer).toContain('box-sizing: border-box')
    expect(contenidoLayer).toContain('h1, h2, h3, h4, h5, h6')
    expect(contenidoLayer).toContain('margin: 0')
  })
})
