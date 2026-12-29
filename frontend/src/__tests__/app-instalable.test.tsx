/**
 * @jest-environment node
 */
import fs from 'fs'
import path from 'path'
import zlib from 'zlib'
import { metadata as metadataAdmin } from '@/app/admin/layout'
import { metadataRaiz } from '@/lib/seo'

jest.mock('@/components/Documento', () => ({ __esModule: true, default: () => null, viewport: {} }))
jest.mock('@/app/admin/Panel', () => ({ __esModule: true, default: () => null }))

const PUBLIC = path.join(__dirname, '../../public')
const FONDO = [0x06, 0x09, 0x12]

type Icono = { src: string; sizes: string; type: string; purpose: string }
const manifest = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'site.webmanifest'), 'utf8'))
const pngs: Icono[] = manifest.icons.filter((i: Icono) => i.type === 'image/png')

/** Decodifica un PNG RGB de 8 bits sin entrelazado; falla si tiene transparencia. */
function leerPng(src: string) {
  const png = fs.readFileSync(path.join(PUBLIC, src))
  const ancho = png.readUInt32BE(16)
  const alto = png.readUInt32BE(20)
  // Profundidad 8 y tipo de color 2 (RGB, sin canal alfa): el fondo es opaco.
  expect([png[24], png[25], png[28]]).toEqual([8, 2, 0])

  const datos: Buffer[] = []
  for (let i = 8; i < png.length; i += 12 + png.readUInt32BE(i)) {
    const tipo = png.toString('ascii', i + 4, i + 8)
    expect(tipo).not.toBe('tRNS')
    if (tipo === 'IDAT') datos.push(png.subarray(i + 8, i + 8 + png.readUInt32BE(i)))
  }

  const crudo = zlib.inflateSync(Buffer.concat(datos))
  const paso = ancho * 3
  const pixeles = Buffer.alloc(paso * alto)
  for (let y = 0; y < alto; y++) {
    const filtro = crudo[y * (paso + 1)]
    for (let x = 0; x < paso; x++) {
      const i = y * paso + x
      const a = x >= 3 ? pixeles[i - 3] : 0
      const b = y > 0 ? pixeles[i - paso] : 0
      const c = x >= 3 && y > 0 ? pixeles[i - paso - 3] : 0
      const p = a + b - c
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)]
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      pixeles[i] = crudo[y * (paso + 1) + 1 + x] + [0, a, b, (a + b) >> 1, paeth][filtro]
    }
  }
  const pixel = (x: number, y: number) => [...pixeles.subarray((y * ancho + x) * 3, (y * ancho + x) * 3 + 3)]
  return { ancho, alto, pixel }
}

describe('app instalable del admin (#335)', () => {
  it('se llama «Folkode Admin» y no sale de /admin', () => {
    expect(manifest).toMatchObject({
      id: '/admin',
      name: 'Folkode Admin',
      short_name: 'Folkode Admin',
      start_url: '/admin',
      scope: '/admin',
      display: 'standalone',
      background_color: '#060912',
      theme_color: '#060912',
    })
  })

  it('el manifest se declara en el panel y no en el sitio público', () => {
    expect(metadataAdmin.manifest).toBe('/site.webmanifest')
    expect(metadataRaiz('es').manifest).toBeUndefined()
    expect(metadataRaiz('en').manifest).toBeUndefined()
  })

  it('tiene entradas «any» y «maskable» separadas, de 192 y 512', () => {
    expect(pngs.map((i) => `${i.purpose} ${i.sizes}`).sort()).toEqual([
      'any 192x192',
      'any 512x512',
      'maskable 192x192',
      'maskable 512x512',
    ])
  })

  it.each(pngs)('$src mide lo que declara y tiene fondo opaco', ({ src, sizes }) => {
    const { ancho, alto, pixel } = leerPng(src)
    expect(`${ancho}x${alto}`).toBe(sizes)
    expect(pixel(0, 0)).toEqual(FONDO)
  })

  it.each(pngs.filter((i) => i.purpose === 'maskable'))(
    '$src: una máscara circular no recorta el símbolo',
    ({ src }) => {
      const { ancho, pixel } = leerPng(src)
      const centro = (ancho - 1) / 2
      let recortados = 0
      for (let y = 0; y < ancho; y++) {
        for (let x = 0; x < ancho; x++) {
          const fuera = Math.hypot(x - centro, y - centro) > ancho * 0.4
          if (fuera && pixel(x, y).some((v, i) => v !== FONDO[i])) recortados++
        }
      }
      expect(recortados).toBe(0)
    },
  )

  it('el ícono de iOS tiene fondo opaco', () => {
    expect(leerPng('/apple-touch-icon.png').pixel(0, 0)).toEqual(FONDO)
  })
})
