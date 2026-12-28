/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'

const proteger = jest.fn(async () => undefined)
jest.mock('next-auth', () => () => ({ auth: proteger }))

import proxy, { config } from '@/proxy'

const pedir = (ruta: string, headers?: Record<string, string>) =>
  (proxy as unknown as (r: NextRequest, e: unknown) => Promise<Response | undefined>)(
    new NextRequest(`http://localhost${ruta}`, { headers }),
    {}
  )
const reescrita = (r?: Response) => new URL(r!.headers.get('x-middleware-rewrite')!).pathname

beforeEach(() => proteger.mockClear())

describe('proxy por idioma (#341)', () => {
  it.each([
    ['/', '/es'],
    ['/nosotros', '/es/nosotros'],
    ['/proyectos/margenx', '/es/proyectos/margenx'],
    ['/en/about', '/en/nosotros'],
    ['/en/projects/margenx', '/en/proyectos/margenx'],
  ])('%s se resuelve como %s', async (ruta, destino) => {
    expect(reescrita(await pedir(ruta))).toBe(destino)
    expect(proteger).not.toHaveBeenCalled()
  })

  it('un navegador en inglés no es redirigido desde /', async () => {
    const respuesta = await pedir('/', { 'accept-language': 'en-US,en' })
    expect(respuesta!.headers.get('location')).toBeNull()
    expect(reescrita(respuesta)).toBe('/es')
  })

  it.each(['/admin', '/admin/clientes', '/admin/archivo.csv'])('%s pasa por la autenticación', async (ruta) => {
    await pedir(ruta)
    expect(proteger).toHaveBeenCalled()
  })

  it('/en/admin no es el panel', async () => {
    await pedir('/en/admin')
    expect(proteger).not.toHaveBeenCalled()
  })

  // Sin pasar por el proxy, el 404 de una dirección con punto no sabe que es en inglés.
  it('el matcher incluye todo lo que está bajo /en', () => {
    expect(config.matcher).toContain('/en/:path*')
  })

  it('el matcher cubre el panel completo y deja afuera la API y los archivos', () => {
    expect(config.matcher).toContain('/admin/:path*')
    const publico = new RegExp(`^${config.matcher[2]}$`)
    for (const ruta of ['/', '/nosotros', '/en/about']) expect(publico.test(ruta)).toBe(true)
    for (const ruta of ['/api/auth/session', '/_next/static/x', '/favicon.ico', '/admin', '/admin/x']) {
      expect(publico.test(ruta)).toBe(false)
    }
  })
})
