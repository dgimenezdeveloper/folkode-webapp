import { render, screen, fireEvent } from '@testing-library/react'
import { signIn } from 'next-auth/react'
import LoginPage from '@/app/admin/login/page'

jest.mock('next-auth', () => {
  class CredentialsSignin extends Error {
    code = 'credentials'
  }
  return {
    __esModule: true,
    CredentialsSignin,
    default: jest.fn((config) => {
      ;(globalThis as { configDeAuth?: unknown }).configDeAuth = config
      return {}
    }),
  }
})
jest.mock('next-auth/providers/credentials', () => ({ __esModule: true, default: (config: unknown) => config }))
jest.mock('next-auth/react', () => ({
  signIn: jest.fn(),
  useSession: () => ({ data: null, status: 'unauthenticated' }),
}))
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), refresh: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

type Config = { providers: { authorize: (c: unknown) => Promise<unknown> }[] }

const credenciales = { email: 'admin@folkode.com.ar', password: 'clave-de-prueba' }

async function autorizar(status: number) {
  await import('@/lib/auth/auth')
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status, json: async () => ({}) })
  return (globalThis as unknown as { configDeAuth: Config }).configDeAuth.providers[0].authorize(credenciales)
}

describe('login bloqueado por demasiados intentos (#216)', () => {
  it('authorize distingue el 429 de las credenciales incorrectas', async () => {
    await expect(autorizar(429)).rejects.toMatchObject({ code: 'demasiados_intentos' })
    await expect(autorizar(401)).resolves.toBeNull()
  })

  it('la pantalla pide esperar en lugar de decir que la clave está mal', async () => {
    ;(signIn as jest.Mock).mockResolvedValue({ error: 'CredentialsSignin', code: 'demasiados_intentos' })
    render(<LoginPage />)

    fireEvent.change(document.querySelector('input[type=email]')!, { target: { value: credenciales.email } })
    fireEvent.change(document.querySelector('input[type=password]')!, { target: { value: credenciales.password } })
    fireEvent.submit(document.querySelector('form')!)

    expect(await screen.findByText(/Probá de nuevo en 15 minutos/)).toBeInTheDocument()
    expect(screen.queryByText('Email o contraseña incorrectos')).not.toBeInTheDocument()
  })
})
