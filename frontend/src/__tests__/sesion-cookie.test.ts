/**
 * @jest-environment node
 */
import { sinReescribirSesion } from '@/lib/auth/cookieDeSesion'
import proxy from '@/proxy'
import { GET } from '@/app/api/auth/[...nextauth]/route'

let mockRespuesta: () => Response
jest.mock('next-auth', () => ({ __esModule: true, default: () => ({ auth: async () => mockRespuesta() }) }))
jest.mock('@/lib/auth/auth', () => ({ handlers: { GET: async () => mockRespuesta(), POST: jest.fn() } }))

const respuesta = (...cookies: string[]) => () => {
  const headers = new Headers()
  for (const cookie of cookies) headers.append('set-cookie', cookie)
  return new Response(null, { headers })
}
const CSRF = 'authjs.csrf-token=abc; Path=/'
const BORRADO = 'authjs.session-token=; Max-Age=0; Path=/'

// Ante un 401 la cookie se borra; una respuesta que llega tarde no tiene que volver a escribirla (#219).
describe('solo el ingreso escribe la cookie de sesión', () => {
  it.each([
    'authjs.session-token=valor; Path=/',
    '__Secure-authjs.session-token=valor; Path=/; Secure',
    'authjs.session-token.0=valor; Path=/',
  ])('descarta la escritura de %s y conserva las demás cookies', (cookie) => {
    const salida = sinReescribirSesion(respuesta(cookie, CSRF)())
    expect(salida.headers.getSetCookie()).toEqual([CSRF])
  })

  it('descarta también el borrado de partes que acompaña a una escritura', () => {
    const salida = sinReescribirSesion(respuesta('authjs.session-token.0=v; Path=/', BORRADO)())
    expect(salida.headers.getSetCookie()).toEqual([])
  })

  it('conserva el borrado de una sesión vencida', () => {
    const salida = sinReescribirSesion(respuesta(BORRADO)())
    expect(salida.headers.getSetCookie()).toEqual([BORRADO])
  })

  const pedirProxy = () => (proxy as unknown as (r: unknown, e: unknown) => Promise<Response>)({ nextUrl: { pathname: '/admin' } }, {})
  const pedirRuta = (ruta: string) =>
    (GET as unknown as (r: unknown) => Promise<Response>)({ nextUrl: new URL(ruta, 'http://localhost') })

  it.each([
    ['el proxy', pedirProxy],
    ['la lectura de sesión', () => pedirRuta('/api/auth/session')],
  ])('%s no renueva la cookie, pero sí la borra', async (_, pedir) => {
    mockRespuesta = respuesta('authjs.session-token=valor; Path=/')
    expect((await pedir()).headers.getSetCookie()).toEqual([])
    mockRespuesta = respuesta(BORRADO)
    expect((await pedir()).headers.getSetCookie()).toEqual([BORRADO])
  })
})
