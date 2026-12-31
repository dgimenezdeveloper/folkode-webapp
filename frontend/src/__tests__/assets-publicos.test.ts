/**
 * @jest-environment node
 */
import fs from 'fs'
import path from 'path'

const PUBLIC = path.join(__dirname, '../../public')
const SRC = path.join(__dirname, '..')

// Se conservan sin referencia en el código: la galería de los casos de estudio (#238),
// las fotos de equipo y avatares cargados desde la base (#235) y el logo que usa el README.
const EXCEPCIONES = [
  /^\/images\/proyectos\//,
  /^\/folkode-oscuro-no-bg\.webp$/,
  /^\/images\/avatars\//,
  /^\/(celi|Daro|dashi|fede|gabrielsosa|laura-gimenez|mauri|Ovejero|sasha)\.webp$/,
]

function archivos(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(dir, e.name)
    return e.isDirectory() ? archivos(ruta) : [ruta]
  })
}

const publicos = archivos(PUBLIC).map((a) => '/' + path.relative(PUBLIC, a).split(path.sep).join('/'))
const fuentes = [
  ...archivos(SRC).filter((a) => /\.(tsx?|css)$/.test(a) && !a.includes('__tests__')),
  path.join(PUBLIC, 'site.webmanifest'),
].map((a) => fs.readFileSync(a, 'utf8')).join('\n')

const referidas = [...new Set(
  [...fuentes.matchAll(/['"`(](\/[\w./-]+\.(?:png|jpe?g|webp|svg|ico|webmanifest))['"`)]/g)].map((m) => m[1]),
)]

const leer = (archivo: string) => fs.readFileSync(path.join(SRC, archivo), 'utf8')

describe('assets públicos (#237)', () => {
  it('public/ pesa menos de 10 MB', () => {
    const total = publicos.reduce((suma, p) => suma + fs.statSync(path.join(PUBLIC, p)).size, 0)
    expect(total).toBeLessThan(10 * 1024 * 1024)
  })

  it('no hay archivos sin uso', () => {
    const sinUso = publicos.filter((p) => !fuentes.includes(p) && !EXCEPCIONES.some((e) => e.test(p)))
    expect(sinUso).toEqual([])
  })

  it('toda ruta referenciada existe y no está vacía', () => {
    const rotas = referidas.filter(
      (r) => !publicos.includes(r) || fs.statSync(path.join(PUBLIC, r)).size === 0,
    )
    expect(rotas).toEqual([])
  })

  it('no hay un service worker vacío', () => {
    expect(publicos).not.toContain('/service-worker.js')
  })

  it('declara un apple-touch-icon de 180×180', () => {
    expect(leer('lib/seo.ts')).toContain("apple: '/apple-touch-icon.png'")
    const png = fs.readFileSync(path.join(PUBLIC, 'apple-touch-icon.png'))
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180])
  })
})

describe('carga inicial (#237)', () => {
  it.each(['components/layout/Navbar.tsx', 'app/admin/login/page.tsx'])(
    '%s: el logo no usa priority porque no es el LCP',
    (archivo) => {
      expect(leer(archivo)).not.toMatch(/^\s*priority\s*$/m)
    },
  )

  it('la primera captura de /proyectos, que es el LCP, carga con prioridad', () => {
    expect(leer('app/[locale]/proyectos/page.tsx')).toContain('prioridad={indice === 0}')
    expect(leer('components/casos/TarjetaDeCaso.tsx')).toContain('priority={prioridad}')
  })

  // El titular (Montserrat) es lo primero que se pinta; precargar también el cuerpo retrasa el LCP.
  it('precarga solo la fuente de los titulares', () => {
    const [titulares, cuerpo] = leer('app/fuentes.ts').split('const plusJakartaSans')

    expect(titulares).not.toContain('preload: false')
    expect(cuerpo.split('export const metadata')[0]).toContain('preload: false')
  })
})