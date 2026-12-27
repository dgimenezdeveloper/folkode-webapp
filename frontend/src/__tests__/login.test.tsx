import React from 'react'
import { readFileSync } from 'fs'
import path from 'path'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { signIn } from 'next-auth/react'
import LoginPage from '@/app/admin/login/page'

const mockReplace = jest.fn()
const mockRefresh = jest.fn()
let mockSearchParamsString = ''

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    refresh: mockRefresh,
  }),
  useSearchParams: () => new URLSearchParams(mockSearchParamsString),
}))

jest.mock('next/link', () => {
  return function MockLink({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    )
  }
})

jest.mock('next/image', () => {
  return function MockImage({
    src,
    alt,
    className,
    width,
    height,
  }: {
    src: string
    alt: string
    className?: string
    width?: number
    height?: number
  }) {
    return React.createElement('img', { src, alt, className, width, height })
  }
})

jest.mock('next-auth/react', () => ({
  signIn: jest.fn(),
}))

const fuente = readFileSync(
  path.join(__dirname, '../app/admin/login/page.tsx'),
  'utf8',
)

describe('Pantalla de Login (/admin/login)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSearchParamsString = ''
  })

  it('no usa colores hexadecimales sueltos ni estilos fuera del sistema visual', () => {
    expect(fuente.match(/#[0-9a-fA-F]{3,8}/g) ?? []).toEqual([])
    expect(fuente).not.toMatch(/text-\[10px\]|text-\[9px\]|text-\[11px\]/)
    expect(fuente).not.toMatch(/backdrop-blur|radial-gradient|bg-clip-text/)
  })

  it.each([
    'text-gray-400',
    'text-gray-500',
    'text-gray-600',
    'text-gray-700',
  ])('no usa %s sobre fondos oscuros', (clase) => {
    expect(fuente).not.toMatch(new RegExp(`(?<![\\w-])${clase}(?![\\w-])`))
  })

  it('muestra el logotipo actualizado, título display y botón primario de marca', () => {
    render(<LoginPage />)

    const logo = screen.getByRole('img', { name: 'Folkode' })
    expect(logo).toHaveAttribute('src', '/Folkode_Logo_Normal_Black_Costado.webp')
    // Con menos altura la palabra «Folkode» del logotipo no se lee.
    expect(logo).toHaveClass('h-16')

    const heading = screen.getByRole('heading', {
      level: 1,
      name: /panel de administración/i,
    })
    expect(heading).toHaveClass('font-display')

    const submit = screen.getByRole('button', { name: /iniciar sesión/i })
    expect(submit).toHaveClass('btn', 'btn-primary')
  })

  it('muestra errores de validación accesibles en correo y contraseña', async () => {
    render(<LoginPage />)

    const emailInput = screen.getByLabelText(/correo electrónico/i)
    const passwordInput = screen.getByLabelText(/^contraseña$/i)

    fireEvent.change(emailInput, { target: { value: 'correo-invalido' } })
    fireEvent.blur(emailInput)
    fireEvent.change(passwordInput, { target: { value: '123' } })
    fireEvent.blur(passwordInput)

    expect(await screen.findByText('Ingresa un formato válido')).toBeInTheDocument()
    expect(screen.getByText('Mínimo 6 caracteres')).toBeInTheDocument()
    expect(emailInput).toHaveAttribute('aria-invalid', 'true')
    expect(passwordInput).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('button', { name: /iniciar sesión/i })).toBeDisabled()
  })

  it('al enviar vacío avisa qué falta, sin llamar a signIn', () => {
    render(<LoginPage />)

    const submit = screen.getByRole('button', { name: /iniciar sesión/i })
    expect(submit).toBeEnabled()
    fireEvent.click(submit)

    expect(screen.getByText('El correo electrónico es requerido')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es requerida')).toBeInTheDocument()
    expect(signIn).not.toHaveBeenCalled()
  })

  it('limita el estilo de autocompletado a los campos del login', () => {
    render(<LoginPage />)
    const css = readFileSync(path.join(__dirname, '../app/globals.css'), 'utf8')

    expect(css).not.toMatch(/input:-webkit-autofill/)
    expect(css).toMatch(/input\.autofill-oscuro:-webkit-autofill/)
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveClass('autofill-oscuro')
    expect(screen.getByLabelText(/^contraseña$/i)).toHaveClass('autofill-oscuro')
  })

  it('el botón deshabilitado no reacciona al puntero', () => {
    const css = readFileSync(path.join(__dirname, '../app/globals.css'), 'utf8')

    expect(css).toMatch(/\.btn-primary:hover:not\(:disabled\)/)
    expect(css).toMatch(/\.btn:disabled\s*{[^}]*cursor: not-allowed/)
  })

  it('permite mostrar y ocultar la contraseña con estado accesible', () => {
    render(<LoginPage />)

    const passwordInput = screen.getByLabelText(/^contraseña$/i)
    const toggleBtn = screen.getByRole('button', { name: /mostrar contraseña/i })

    expect(toggleBtn).toBeDisabled()
    fireEvent.change(passwordInput, { target: { value: 'secreta123' } })
    expect(toggleBtn).toBeEnabled()
    expect(passwordInput).toHaveAttribute('type', 'password')
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(toggleBtn)
    expect(passwordInput).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: /ocultar contraseña/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('envía las credenciales y redirige al callbackUrl', async () => {
    mockSearchParamsString = 'callbackUrl=%2Fadmin%2Fproyectos'
    ;(signIn as jest.Mock).mockResolvedValue({ ok: true, error: null })

    render(<LoginPage />)

    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: 'admin@folkode.com.ar' },
    })
    fireEvent.change(screen.getByLabelText(/^contraseña$/i), {
      target: { value: 'password123' },
    })
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }))

    await waitFor(() => {
      expect(signIn).toHaveBeenCalledWith('credentials', {
        email: 'admin@folkode.com.ar',
        password: 'password123',
        redirect: false,
        redirectTo: '/admin/proyectos',
      })
      expect(mockReplace).toHaveBeenCalledWith('/admin/proyectos')
      expect(mockRefresh).toHaveBeenCalled()
    })
  })

  it.each([
    ['https://sitio-externo.test', '/admin'],
    ['//sitio-externo.test', '/admin'],
    ['/\\sitio-externo.test', '/admin'],
    ['http://localhost//sitio-externo.test', '/admin'],
    ['javascript:alert(1)', '/admin'],
    ['/administrador', '/admin'],
    ['http://[', '/admin'],
    // El proxy manda la URL completa: se conserva la ruta con su consulta.
    ['http://localhost:3000/admin/proyectos?page=2#lista', '/admin/proyectos?page=2#lista'],
  ])('con callbackUrl=%s redirige a %s', async (callbackUrl, destino) => {
    mockSearchParamsString = new URLSearchParams({ callbackUrl }).toString()
    ;(signIn as jest.Mock).mockResolvedValue({ ok: true, error: null })
    render(<LoginPage />)

    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: 'admin@folkode.com.ar' },
    })
    fireEvent.change(screen.getByLabelText(/^contraseña$/i), {
      target: { value: 'password123' },
    })
    fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }))

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith(destino))
  })

  it('muestra alerta si signIn devuelve error o si llega error=CredentialsSignin en la URL', async () => {
    mockSearchParamsString = 'error=CredentialsSignin'
    render(<LoginPage />)

    expect(screen.getByRole('alert')).toHaveTextContent('Credenciales inválidas')

    ;(signIn as jest.Mock).mockResolvedValue({ error: 'CredentialsSignin' })
    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: 'admin@folkode.com.ar' },
    })
    fireEvent.change(screen.getByLabelText(/^contraseña$/i), {
      target: { value: 'wrongpass' },
    })
    fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Email o contraseña incorrectos',
      )
    })
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('redirige directo a /admin/proyectos cuando inicia sesión un EDITOR sin callbackUrl [RV-M3]', async () => {
    ;(signIn as jest.Mock).mockResolvedValue({ ok: true, error: null })
    const fetchPrevio = global.fetch
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ user: { role: 'EDITOR' } }),
    })

    try {
      render(<LoginPage />)
      fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
        target: { value: 'editor@example.com' },
      })
      fireEvent.change(screen.getByLabelText(/^contraseña$/i), {
        target: { value: 'password123' },
      })
      fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }))

      await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/admin/proyectos'))
    } finally {
      global.fetch = fetchPrevio
    }
  })
})
