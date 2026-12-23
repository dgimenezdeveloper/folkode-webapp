import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { signIn, signOut } from 'next-auth/react'
import authConfig from '@/lib/auth/auth.config'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { fetchApi } from '@/services/api'
import LoginPage from '@/app/admin/login/page'

let mockQuery = ''
let mockEstado = 'unauthenticated'
jest.mock('next-auth/react', () => ({
  signIn: jest.fn(),
  signOut: jest.fn(),
  useSession: () => ({ data: null, status: mockEstado }),
}))
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), refresh: jest.fn() }),
  useSearchParams: () => new URLSearchParams(mockQuery),
}))

const SIETE_DIAS = 7 * 24 * 60 * 60
// Token de prueba sin firma válida: solo importa su `exp`.
const tokenQueVence = (enSegundos: number) =>
  `x.${Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + enSegundos })).toString('base64url')}.x`

type Jwt = (p: { token: Record<string, unknown>; user?: Record<string, unknown> }) => unknown
const jwt = authConfig.callbacks.jwt as unknown as Jwt

const responder = (status: number) => {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 300, status, json: async () => ({}) })
}
const conToken = { headers: { Authorization: 'Bearer abc' } }
const DESTINO = { callbackUrl: '/admin/login?error=SesionVencida' }

describe('duración de la sesión (#219)', () => {
  it('dura lo mismo que el JWT del backend', () => {
    expect(authConfig.session).toEqual({ strategy: 'jwt', maxAge: SIETE_DIAS })
  })

  it('guarda los datos del usuario al ingresar', () => {
    const accessToken = tokenQueVence(60)
    expect(jwt({ token: {}, user: { id: '1', role: 'ADMIN', accessToken } })).toEqual({
      id: '1',
      role: 'ADMIN',
      accessToken,
    })
  })

  it('invalida la sesión cuando vence el token, aunque la cookie siga viva', () => {
    expect(jwt({ token: { accessToken: tokenQueVence(-1) } })).toBeNull()
  })

  it('conserva la sesión si el token sigue vigente o no se puede leer', () => {
    const vigente = { accessToken: tokenQueVence(60) }
    expect(jwt({ token: vigente })).toBe(vigente)
    const ilegible = { accessToken: 'no-es-un-jwt' }
    expect(jwt({ token: ilegible })).toBe(ilegible)
  })

  it('getAccessToken devuelve el token de la sesión', () => {
    expect(getAccessToken({ accessToken: 'abc' } as never)).toBe('abc')
    expect(getAccessToken(null)).toBeUndefined()
  })
})

describe('401 del backend (#219)', () => {
  beforeEach(() => jest.clearAllMocks())

  it.each([
    ['403', 403, conToken],
    ['401 sin token', 401, {}],
  ])('no cierra la sesión ante un %s', async (_, status, opciones) => {
    responder(status)
    await expect(fetchApi('/api/clients', opciones)).rejects.toMatchObject({ status })
    await new Promise((r) => setTimeout(r, 0))
    expect(signOut).not.toHaveBeenCalled()
  })

  // Va en este orden: el cierre se dispara una sola vez por carga de la página.
  it('cierra la sesión una sola vez aunque fallen varios pedidos, y el error llega igual', async () => {
    responder(401)
    const pedidos = [fetchApi('/api/clients', conToken), fetchApi('/api/projects', conToken)]
    for (const pedido of pedidos) await expect(pedido).rejects.toMatchObject({ status: 401 })

    await waitFor(() => expect(signOut).toHaveBeenCalledWith(DESTINO))
    expect(signOut).toHaveBeenCalledTimes(1)
  })

  it('el login explica que la sesión venció', () => {
    mockQuery = 'error=SesionVencida'
    render(<LoginPage />)
    expect(screen.getByRole('alert')).toHaveTextContent('Tu sesión venció. Volvé a iniciar sesión.')
  })

  // Las precargas del panel pueden reponer la cookie después del primer cierre.
  // Se espera a que termine la lectura de sesión: si está en curso, la repone otra vez.
  it.each([
    ['authenticated', 'error=SesionVencida', 1],
    ['loading', 'error=SesionVencida', 0],
    ['unauthenticated', 'error=SesionVencida', 0],
    ['authenticated', '', 0],
  ])('con la sesión %s y "%s", el login la cierra %i veces', (estado, query, veces) => {
    mockEstado = estado
    mockQuery = query
    render(<LoginPage />)
    expect(signOut).toHaveBeenCalledTimes(veces)
    if (veces) expect(signOut).toHaveBeenCalledWith({ redirect: false })
  })

  it('no cierra la sesión que se acaba de abrir desde el aviso', async () => {
    mockEstado = 'unauthenticated'
    mockQuery = 'error=SesionVencida'
    ;(signIn as jest.Mock).mockResolvedValue({ ok: true })
    const { rerender } = render(<LoginPage />)

    fireEvent.change(screen.getByLabelText(/correo electrónico/i), { target: { value: 'admin@folkode.com.ar' } })
    fireEvent.change(screen.getByLabelText(/^contraseña$/i), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }))
    await waitFor(() => expect(signIn).toHaveBeenCalled())
    mockEstado = 'authenticated'
    rerender(<LoginPage />)

    expect(signOut).not.toHaveBeenCalled()
  })

  // Sin `redirectTo`, signIn usa la URL actual y toma su `?error=` como un fallo del ingreso.
  it('volver a ingresar desde el aviso no arrastra el error de la URL', async () => {
    mockQuery = 'error=SesionVencida'
    ;(signIn as jest.Mock).mockResolvedValue({ ok: true })
    render(<LoginPage />)

    fireEvent.change(screen.getByLabelText(/correo electrónico/i), { target: { value: 'admin@folkode.com.ar' } })
    fireEvent.change(screen.getByLabelText(/^contraseña$/i), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }))

    await waitFor(() => expect(signIn).toHaveBeenCalledWith('credentials', expect.objectContaining({ redirectTo: '/admin' })))
  })
})
