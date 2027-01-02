import { render, screen, fireEvent, waitFor, act, cleanup } from '@testing-library/react'
import { signIn, signOut, useSession } from 'next-auth/react'
import {
  startAuthentication,
  startRegistration,
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
} from '@simplewebauthn/browser'
import LoginPage from '@/app/admin/login/page'
import { ESPERA_DE_LA_OFERTA_MS } from '@/lib/auth/huella'
import SeguridadPage from '@/app/admin/seguridad/page'
import { BloqueoConHuella } from '@/components/admin/BloqueoConHuella'
import { CLAVE_DEL_DISPOSITIVO, CLAVE_ABIERTO } from '@/lib/auth/huella'
import { puedeVerRutaAdmin } from '@/lib/auth/permisos'

jest.mock('next-auth/react', () => ({ signIn: jest.fn(), signOut: jest.fn(), useSession: jest.fn() }))
jest.mock('@simplewebauthn/browser', () => ({
  startAuthentication: jest.fn(),
  startRegistration: jest.fn(),
  browserSupportsWebAuthn: jest.fn(),
  platformAuthenticatorIsAvailable: jest.fn(),
}))
const mockReplace = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, refresh: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

const sesion = { user: { id: 'u1', role: 'ADMIN' }, accessToken: 'token' }
const marca = () => localStorage.setItem(CLAVE_DEL_DISPOSITIVO, JSON.stringify({ id: 'llave-1', userId: 'u1' }))
const llamadas: [string, RequestInit | undefined][] = []
let llaves: unknown[] = []
let rol = 'ADMIN'

beforeEach(() => {
  jest.clearAllMocks()
  localStorage.clear()
  sessionStorage.clear()
  llamadas.length = 0
  llaves = []
  rol = 'ADMIN'
  jest.mocked(useSession).mockReturnValue({ data: sesion, status: 'authenticated' } as never)
  jest.mocked(browserSupportsWebAuthn).mockReturnValue(true)
  jest.mocked(platformAuthenticatorIsAvailable).mockResolvedValue(true)
  jest.mocked(startAuthentication).mockResolvedValue({ id: 'llave-1' } as never)
  jest.mocked(startRegistration).mockResolvedValue({ id: 'llave-1' } as never)
  jest.mocked(signIn).mockResolvedValue({ ok: true } as never)
  global.fetch = jest.fn(async (url: string, opciones?: RequestInit) => {
    llamadas.push([String(url), opciones])
    const cuerpo = String(url).endsWith('/api/auth/session')
      ? { user: { id: 'u1', role: rol }, accessToken: 'token' }
      : String(url).endsWith('/passkeys') && !opciones?.method
        ? llaves
        : String(url).endsWith('/passkeys')
          ? { id: 'llave-1', nombre: 'Mi celular', creadoEn: '2026-12-30T12:00:00.000Z', usadoEn: null }
          : { challenge: 'x' }
    return { ok: true, status: opciones?.method === 'DELETE' ? 204 : 200, json: async () => cuerpo }
  }) as never
})

const contenido = () => (
  <BloqueoConHuella>
    <input aria-label="Borrador" />
  </BloqueoConHuella>
)
const tapado = () => screen.getByLabelText('Borrador').closest('[inert]') !== null
const ocultarYVolver = (milisegundos: number) => {
  const estado = jest.spyOn(document, 'visibilityState', 'get')
  const ahora = Date.now()
  estado.mockReturnValue('hidden')
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  const reloj = jest.spyOn(Date, 'now').mockReturnValue(ahora + milisegundos)
  estado.mockReturnValue('visible')
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  reloj.mockRestore()
  estado.mockRestore()
}

describe('bloqueo al abrir la app (#359)', () => {
  it('sin huella activada en el dispositivo no bloquea', () => {
    render(contenido())
    expect(tapado()).toBe(false)
    expect(startAuthentication).not.toHaveBeenCalled()
  })

  it('no bloquea a otra cuenta por la huella que activó alguien antes', () => {
    localStorage.setItem(CLAVE_DEL_DISPOSITIVO, JSON.stringify({ id: 'llave-1', userId: 'otra' }))
    render(contenido())
    expect(tapado()).toBe(false)
  })

  it('al abrir pide la huella sola y muestra el panel cuando la acepta', async () => {
    marca()
    render(contenido())
    expect(tapado()).toBe(true)
    await waitFor(() => expect(tapado()).toBe(false))
    expect(JSON.parse(String(llamadas[0][1]?.body))).toEqual({ credentialId: 'llave-1' })
    expect(llamadas[1][0]).toContain('/api/auth/passkeys/comprobar')
    // Renovar la sesión recargaba las pantallas de edición y pisaba lo que se estaba cambiando.
    expect(signIn).not.toHaveBeenCalled()
  })

  it('cancelar no vuelve a pedir la huella sola al recuperar la pantalla', async () => {
    marca()
    jest.mocked(startAuthentication).mockRejectedValue(new Error())
    render(contenido())
    await screen.findByRole('alert')

    ocultarYVolver(2_000)
    expect(startAuthentication).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Desbloquear' })).toHaveFocus()

    ocultarYVolver(61_000)
    await waitFor(() => expect(startAuthentication).toHaveBeenCalledTimes(2))
  })

  it('si se cancela queda bloqueado, con botón para reintentar y salida por contraseña', async () => {
    marca()
    jest.mocked(startAuthentication).mockRejectedValueOnce(Object.assign(new Error(), { name: 'NotAllowedError' }))
    render(contenido())
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(tapado()).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Entrar con contraseña' }))
    expect(signOut).toHaveBeenCalledWith({ callbackUrl: '/admin/login' })

    fireEvent.click(screen.getByRole('button', { name: 'Desbloquear' }))
    await waitFor(() => expect(tapado()).toBe(false))
  })

  it('al volver después de un minuto se bloquea sin perder lo que se estaba escribiendo', async () => {
    marca()
    sessionStorage.setItem(CLAVE_ABIERTO, '1')
    jest.mocked(startAuthentication).mockRejectedValue(new Error())
    render(contenido())
    expect(tapado()).toBe(false)
    fireEvent.change(screen.getByLabelText('Borrador'), { target: { value: 'a medio escribir' } })

    ocultarYVolver(30_000)
    expect(tapado()).toBe(false)

    ocultarYVolver(61_000)
    await screen.findByRole('alert')
    expect(tapado()).toBe(true)
    expect(screen.getByLabelText('Borrador')).toHaveValue('a medio escribir')
  })

  it('si el dispositivo fue dado de baja, borra la marca y cierra la sesión', async () => {
    marca()
    global.fetch = jest.fn(async (url: string) =>
      String(url).endsWith('/comprobar')
        ? { ok: false, status: 401, json: async () => ({ code: 'UNKNOWN_PASSKEY', error: 'Dado de baja' }) }
        : { ok: true, status: 200, json: async () => ({ challenge: 'x' }) },
    ) as never
    render(contenido())
    await waitFor(() => expect(signOut).toHaveBeenCalled())
    expect(localStorage.getItem(CLAVE_DEL_DISPOSITIVO)).toBeNull()
  })
})

describe('bloqueo sin sesión en pantalla (#366)', () => {
  const sinSesion = () => jest.mocked(useSession).mockReturnValue({ data: null, status: 'unauthenticated' } as never)

  it('si la sesión deja de leerse, el panel bloqueado sigue tapado', async () => {
    marca()
    jest.mocked(startAuthentication).mockRejectedValue(new Error())
    const vista = render(contenido())
    await screen.findByRole('alert')

    sinSesion()
    vista.rerender(contenido())
    expect(tapado()).toBe(true)
    expect(screen.getByRole('button', { name: 'Desbloquear' })).toBeInTheDocument()
  })

  it('al montar sin sesión en un dispositivo activado queda tapado', async () => {
    marca()
    sinSesion()
    jest.mocked(startAuthentication).mockRejectedValue(new Error())
    render(contenido())
    expect(tapado()).toBe(true)
    await screen.findByRole('alert')
  })
})

describe('ingreso con huella (#359)', () => {
  it('entra sin correo ni contraseña y recuerda el dispositivo', async () => {
    render(<LoginPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Entrar con desbloqueo del dispositivo' }))
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/admin'))
    expect(signIn).toHaveBeenCalledWith('passkey', expect.objectContaining({ respuesta: '{"id":"llave-1"}' }))
    expect(JSON.parse(localStorage.getItem(CLAVE_DEL_DISPOSITIVO)!)).toEqual({ id: 'llave-1', userId: 'u1' })
    expect(sessionStorage.getItem(CLAVE_ABIERTO)).toBe('1')
  })

  it('no ofrece la huella si el navegador no la admite', () => {
    jest.mocked(browserSupportsWebAuthn).mockReturnValue(false)
    render(<LoginPage />)
    expect(screen.queryByRole('button', { name: 'Entrar con desbloqueo del dispositivo' })).toBeNull()
  })
})

describe('ofrecer la huella al entrar con contraseña (#359)', () => {
  const entrarConContrasena = () => {
    render(<LoginPage />)
    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'a@folkode.com.ar' } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'secreta' } })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
  }
  const activar = () => screen.findByRole('button', { name: 'Activar desbloqueo del dispositivo' })
  const sinOferta = async () => {
    await waitFor(() => expect(mockReplace).toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: 'Activar desbloqueo del dispositivo' })).toBeNull()
  }

  it('la primera vez la ofrece y la activa sin volver a pedir la contraseña', async () => {
    entrarConContrasena()
    const boton = await activar()
    expect(mockReplace).not.toHaveBeenCalled()

    fireEvent.click(boton)
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/admin'))
    const opciones = llamadas.find(([url]) => url.endsWith('/opciones-de-registro'))!
    expect(JSON.parse(String(opciones[1]?.body))).toEqual({ password: 'secreta' })
    expect(JSON.parse(localStorage.getItem(CLAVE_DEL_DISPOSITIVO)!)).toEqual({ id: 'llave-1', userId: 'u1' })
  })

  it('con «Ahora no» entra y no vuelve a ofrecerla', async () => {
    entrarConContrasena()
    fireEvent.click(await screen.findByRole('button', { name: 'Ahora no' }))
    expect(mockReplace).toHaveBeenCalledWith('/admin')
    expect(startRegistration).not.toHaveBeenCalled()

    cleanup()
    mockReplace.mockClear()
    entrarConContrasena()
    await sinOferta()
  })

  it('si se cancela la huella avisa y deja seguir', async () => {
    jest.mocked(startRegistration).mockRejectedValue(Object.assign(new Error(), { name: 'NotAllowedError' }))
    entrarConContrasena()
    fireEvent.click(await activar())
    expect(await screen.findByRole('alert')).toHaveTextContent('Se canceló la verificación.')
    expect(mockReplace).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Ahora no' })).toBeEnabled()
  })

  it.each([
    ['el dispositivo ya la tiene activada', () => marca()],
    ['el equipo no tiene huella ni rostro', () => jest.mocked(platformAuthenticatorIsAvailable).mockResolvedValue(false)],
    ['el rol no usa el panel', () => void (rol = 'VIEWER')],
  ])('no la ofrece si %s', async (_caso, preparar) => {
    preparar()
    entrarConContrasena()
    await sinOferta()
  })
})

describe('vencimiento de la oferta (#366)', () => {
  afterEach(() => jest.useRealTimers())

  it('si no se contesta, vence y entra al panel sin descartarla para después', async () => {
    jest.useFakeTimers()
    render(<LoginPage />)
    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'a@b.com' } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'secreta123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    await screen.findByRole('button', { name: 'Ahora no' })

    act(() => void jest.advanceTimersByTime(ESPERA_DE_LA_OFERTA_MS))
    expect(mockReplace).toHaveBeenCalledWith('/admin')
    expect(localStorage.getItem('folkode:huella-no')).toBeNull()
  })
})

describe('pantalla de seguridad (#359)', () => {
  it('EDITOR también puede entrar', () => {
    expect(puedeVerRutaAdmin('/admin/seguridad', 'EDITOR')).toBe(true)
  })

  it('activa este dispositivo con la contraseña actual', async () => {
    render(<SeguridadPage />)
    fireEvent.change(await screen.findByLabelText(/Contraseña actual/), { target: { value: 'secreta' } })
    fireEvent.click(screen.getByRole('button', { name: 'Activar en este dispositivo' }))
    await waitFor(() => expect(startRegistration).toHaveBeenCalledWith({ optionsJSON: { challenge: 'x' } }))
    await waitFor(() => expect(localStorage.getItem(CLAVE_DEL_DISPOSITIVO)).toContain('llave-1'))
    const opciones = llamadas.find(([url]) => url.endsWith('/opciones-de-registro'))!
    expect(JSON.parse(String(opciones[1]?.body))).toEqual({ password: 'secreta' })
  })

  it('al dar de baja avisa que se cierran las sesiones, borra la marca y sale', async () => {
    marca()
    llaves = [{ id: 'llave-1', nombre: 'Mi celular', creadoEn: '2026-12-30T12:00:00.000Z', usadoEn: null }]
    render(<SeguridadPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Dar de baja Mi celular' }))
    expect(screen.getByText(/se cierran todas las sesiones/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Dar de baja' }))
    await waitFor(() => expect(signOut).toHaveBeenCalled())
    expect(localStorage.getItem(CLAVE_DEL_DISPOSITIVO)).toBeNull()
  })
})

describe('cerrar todas las sesiones (#366)', () => {
  it('pide confirmación, cierra en el servidor y sale', async () => {
    render(<SeguridadPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar todas las sesiones' }))
    expect(llamadas.some(([url]) => url.endsWith('/api/auth/cerrar-sesiones'))).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesiones' }))
    await waitFor(() => expect(signOut).toHaveBeenCalledWith({ callbackUrl: '/admin/login' }))
    const [, opciones] = llamadas.find(([url]) => url.endsWith('/api/auth/cerrar-sesiones'))!
    expect(opciones?.method).toBe('POST')
    expect(new Headers(opciones?.headers).get('authorization')).toBe('Bearer token')
  })
})
