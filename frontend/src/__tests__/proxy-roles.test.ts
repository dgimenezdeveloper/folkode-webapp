/**
 * @jest-environment node
 */
import authConfig from '@/lib/auth/auth.config'
import { destinoSeguro } from '@/lib/destino'

const { session: armarSesion, authorized } =
  authConfig.callbacks as unknown as {
    session?: (datos: unknown) => { user: { role?: string } }
    authorized: (datos: unknown) => boolean | Response
  }

// Reproduce lo que hace el proxy: arma la sesión desde el token y decide si deja pasar.
function navegar(role: string, ruta: string) {
  const inicial = { user: { name: 'Persona' } }
  const auth = armarSesion?.({ session: inicial, token: { role } }) ?? inicial
  return authorized({
    auth,
    request: { nextUrl: new URL(`http://localhost${ruta}`) },
  })
}

describe('El proxy y los roles (#220, #222)', () => {
  it('saca del admin a VIEWER', () => {
    const respuesta = navegar('VIEWER', '/admin') as Response

    expect(respuesta).toBeInstanceOf(Response)
    expect(respuesta.headers.get('location')).toBe('http://localhost/')
  })

  it.each([
    '/admin',
    '/admin/proyectos',
    '/admin/clientes',
    '/admin/finanzas',
    '/admin/mensajes',
    '/admin/configuracion',
    '/admin/usuarios',
  ])('deja pasar a ADMIN a %s', (ruta) => {
    expect(navegar('ADMIN', ruta)).toBe(true)
  })

  it.each([
    '/admin/proyectos',
    '/admin/proyectos/nuevo',
    '/admin/proyectos/p1/editar',
    '/admin/testimonios',
    '/admin/testimonios/nuevo',
    '/admin/equipo',
    '/admin/equipo/m1/editar',
  ])('deja pasar a EDITOR a %s', (ruta) => {
    expect(navegar('EDITOR', ruta)).toBe(true)
  })

  it.each([
    '/admin',
    '/admin/clientes',
    '/admin/clientes/nuevo',
    '/admin/finanzas',
    '/admin/finanzas/nueva',
    '/admin/mensajes',
    '/admin/configuracion',
    '/admin/usuarios',
    '/admin/equipo-extra',
    '/admin/proyectos-extra',
  ])('redirige a EDITOR desde %s hacia /admin/proyectos', (ruta) => {
    const respuesta = navegar('EDITOR', ruta) as Response

    expect(respuesta).toBeInstanceOf(Response)
    expect(respuesta.headers.get('location')).toBe(
      'http://localhost/admin/proyectos',
    )
  })
})

// El ingreso no puede rebotar a VIEWER: es la única forma de cambiar de usuario.
describe('El ingreso con sesión iniciada (#188)', () => {
  it('deja a VIEWER volver al formulario', () => {
    expect(navegar('VIEWER', '/admin/login')).toBe(true)
  })

  it('manda a ADMIN al panel', () => {
    const respuesta = navegar('ADMIN', '/admin/login') as Response

    expect(respuesta.headers.get('location')).toBe('http://localhost/admin')
  })

  it('manda a EDITOR a /admin/proyectos', () => {
    const respuesta = navegar('EDITOR', '/admin/login') as Response

    expect(respuesta.headers.get('location')).toBe(
      'http://localhost/admin/proyectos',
    )
  })
})

describe('El destino después del ingreso (#222)', () => {
  it('no manda a EDITOR a una sección que no puede ver', () => {
    expect(destinoSeguro('/admin/finanzas', 'EDITOR')).toBe('/admin/proyectos')
  })

  it('respeta una ruta de proyectos para EDITOR', () => {
    expect(destinoSeguro('/admin/proyectos/nuevo', 'EDITOR')).toBe('/admin/proyectos/nuevo')
  })
})
