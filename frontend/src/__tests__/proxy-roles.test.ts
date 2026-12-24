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

// El ingreso no puede rebotar a VIEWER: es la única forma de cambiar de usuario.
describe('El ingreso con sesión iniciada (#188)', () => {
  function entrarAlIngreso(role: string) {
    const inicial = { user: { name: 'Persona' } }
    const auth = armarSesion?.({ session: inicial, token: { role } }) ?? inicial
    return authorized({ auth, request: { nextUrl: new URL('http://localhost/admin/login') } })
  }

  it('deja a VIEWER volver al formulario', () => {
    expect(entrarAlIngreso('VIEWER')).toBe(true)
  })

  it.each(['ADMIN', 'EDITOR'])('manda a %s al panel', (role) => {
    const respuesta = entrarAlIngreso(role) as Response

    expect(respuesta.headers.get('location')).toBe('http://localhost/admin')
  })
})
