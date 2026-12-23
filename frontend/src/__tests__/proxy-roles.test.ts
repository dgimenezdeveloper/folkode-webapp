/**
 * @jest-environment node
 */
import authConfig from '@/lib/auth/auth.config'

const { session: armarSesion, authorized } = authConfig.callbacks as unknown as {
  session?: (datos: unknown) => { user: { role?: string } }
  authorized: (datos: unknown) => boolean | Response
}

// Reproduce lo que hace el proxy: arma la sesión desde el token y decide si deja pasar.
function entrarAlAdmin(role: string) {
  const inicial = { user: { name: 'Persona' } }
  const auth = armarSesion?.({ session: inicial, token: { role } }) ?? inicial
  return authorized({ auth, request: { nextUrl: new URL('http://localhost/admin') } })
}

describe('El proxy y los roles (#220)', () => {
  it('saca del admin a VIEWER', () => {
    const respuesta = entrarAlAdmin('VIEWER') as Response

    expect(respuesta).toBeInstanceOf(Response)
    expect(respuesta.headers.get('location')).toBe('http://localhost/')
  })

  it('deja pasar a ADMIN', () => {
    expect(entrarAlAdmin('ADMIN')).toBe(true)
  })
})
