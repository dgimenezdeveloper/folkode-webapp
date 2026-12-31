import { render, screen, fireEvent, within, act } from '@testing-library/react'
import AdminLayout from '@/app/admin/Panel'

let rol = 'ADMIN'
let ruta = '/admin/proyectos/nuevo'
jest.mock('next/navigation', () => ({
  usePathname: () => ruta,
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}))
jest.mock('next-auth/react', () => ({
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
  useSession: () => ({ data: { user: { name: 'Admin', role: rol } }, status: 'authenticated' }),
  signOut: jest.fn(),
}))

const contenido = (
  <>
    <p>contenido</p>
    <input aria-label="campo" />
    <div style={{ overflowX: 'auto' }} data-testid="tabla">
      <span>celda</span>
    </div>
  </>
)
const montar = () => render(<AdminLayout>{contenido}</AdminLayout>)
const menu = () => within(screen.getByRole('complementary'))
const abierto = () =>
  screen.getByRole('button', { name: 'Abrir navegación lateral' }).getAttribute('aria-expanded') === 'true'

function deslizar(el: Element, desde: [number, number], hasta: [number, number]) {
  fireEvent.touchStart(el, { touches: [{ clientX: desde[0], clientY: desde[1] }] })
  fireEvent.touchEnd(el, { changedTouches: [{ clientX: hasta[0], clientY: hasta[1] }] })
}

const ancho = (px: number) => Object.defineProperty(window, 'innerWidth', { value: px, configurable: true })

afterEach(() => jest.useRealTimers())

beforeEach(() => {
  jest.useFakeTimers()
  rol = 'ADMIN'
  ruta = '/admin/proyectos/nuevo'
  localStorage.clear()
  ancho(1280)
})

describe('menú lateral del admin (#331)', () => {
  it('es plano y no enlaza a Configuración', () => {
    montar()
    const enlaces = within(menu().getByRole('navigation')).getAllByRole('link')

    expect(enlaces.map((e) => e.getAttribute('href'))).toEqual([
      '/admin',
      '/admin/proyectos',
      '/admin/clientes',
      '/admin/finanzas',
      '/admin/mensajes',
      '/admin/testimonios',
      '/admin/equipo',
      '/admin/seguridad',
      '/admin/configuracion',
    ])
    expect(menu().getByRole('link', { name: 'Proyectos' }).getAttribute('aria-current')).toBe('page')
  })

  it('un EDITOR solo ve Proyectos, Testimonios, Equipo y Seguridad', () => {
    rol = 'EDITOR'
    montar()
    const enlaces = within(menu().getByRole('navigation')).getAllByRole('link')

    expect(enlaces.map((e) => e.textContent)).toEqual([
      'Proyectos',
      'Testimonios',
      'Equipo',
      'Seguridad',
      'Configuración',
    ])
  })

  it('queda fijo al alto de la pantalla y se desplaza entero si no entra', () => {
    montar()
    const clases = screen.getByRole('complementary').className.split(/\s+/)

    expect(clases).toEqual(expect.arrayContaining(['fixed', 'h-dvh', 'overflow-y-auto']))
    expect(clases).not.toContain('lg:relative')
  })

  it('se pliega a íconos con nombre accesible y lo recuerda', () => {
    const { unmount } = montar()
    expect(menu().getByRole('link', { name: 'Clientes' }).getAttribute('aria-label')).toBeNull()

    fireEvent.click(menu().getByRole('button', { name: 'Plegar menú' }))
    expect(menu().getByRole('link', { name: 'Clientes' }).getAttribute('aria-label')).toBe('Clientes')
    expect(menu().getByRole('button', { name: 'Cerrar sesión' }).getAttribute('aria-label')).toBe('Cerrar sesión')

    unmount()
    montar()
    expect(menu().getByRole('button', { name: 'Desplegar menú' })).toBeTruthy()
  })

  it('plegado, la cabecera no conserva el margen ancho que aplastaba el logo', () => {
    montar()
    fireEvent.click(menu().getByRole('button', { name: 'Plegar menú' }))
    const cabecera = menu().getByRole('link', { name: 'Inicio del panel' }).parentElement!

    expect(cabecera.className).toContain('lg:px-0')
    expect(cabecera.className).not.toContain('lg:px-8')
  })

  it('plegado, muestra el nombre al enfocar o pasar el mouse, y Escape lo oculta', () => {
    montar()
    fireEvent.click(menu().getByRole('button', { name: 'Plegar menú' }))
    const enlace = menu().getByRole('link', { name: 'Finanzas' })

    fireEvent.focus(enlace)
    expect(screen.getByRole('tooltip').textContent).toBe('Finanzas')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).toBeNull()

    fireEvent.mouseEnter(enlace)
    expect(screen.getByRole('tooltip').textContent).toBe('Finanzas')
    fireEvent.mouseLeave(enlace)
    act(() => jest.runOnlyPendingTimers())
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('el nombre no se oculta si el mouse pasa del ícono a él (WCAG 1.4.13)', () => {
    montar()
    fireEvent.click(menu().getByRole('button', { name: 'Plegar menú' }))
    const enlace = menu().getByRole('link', { name: 'Finanzas' })

    fireEvent.mouseEnter(enlace)
    fireEvent.mouseLeave(enlace)
    fireEvent.mouseEnter(screen.getByRole('tooltip'))
    act(() => jest.runOnlyPendingTimers())
    expect(screen.getByRole('tooltip').textContent).toBe('Finanzas')

    fireEvent.mouseLeave(screen.getByRole('tooltip'))
    act(() => jest.runOnlyPendingTimers())
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('si el navegador no deja guardar, igual se pliega', () => {
    const guardar = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    montar()

    fireEvent.click(menu().getByRole('button', { name: 'Plegar menú' }))
    expect(menu().getByRole('button', { name: 'Desplegar menú' })).toBeTruthy()
    guardar.mockRestore()
    fireEvent.click(menu().getByRole('button', { name: 'Desplegar menú' }))
  })

  it('en celular se abre deslizando hacia la derecha', () => {
    ancho(360)
    montar()
    deslizar(screen.getByText('contenido'), [120, 300], [240, 310])

    expect(abierto()).toBe(true)
  })

  it.each([
    ['desde el borde, que es de «Atrás»', 'contenido', [10, 300], [200, 300]],
    ['en vertical', 'contenido', [120, 100], [200, 400]],
    ['muy corto', 'contenido', [120, 300], [150, 300]],
    ['hacia la izquierda', 'contenido', [240, 300], [100, 300]],
  ] as const)('no se abre deslizando %s', (_caso, texto, desde, hasta) => {
    ancho(360)
    montar()
    deslizar(screen.getByText(texto), [...desde], [...hasta])

    expect(abierto()).toBe(false)
  })

  it('no interfiere con los campos ni con las tablas que se desplazan de costado', () => {
    ancho(360)
    montar()
    const tabla = screen.getByTestId('tabla')
    Object.defineProperty(tabla, 'scrollWidth', { value: 900 })
    Object.defineProperty(tabla, 'clientWidth', { value: 320 })

    deslizar(screen.getByLabelText('campo'), [120, 300], [240, 300])
    deslizar(screen.getByText('celda'), [120, 300], [240, 300])

    expect(abierto()).toBe(false)
  })

  it('deslizar en el login no deja el menú abierto al ingresar', () => {
    ancho(360)
    ruta = '/admin/login'
    const { rerender } = montar()
    deslizar(screen.getByText('contenido'), [120, 300], [240, 300])

    ruta = '/admin'
    rerender(<AdminLayout>{contenido}</AdminLayout>)

    expect(abierto()).toBe(false)
  })

  it('con un diálogo abierto, deslizar sobre su fondo no abre el menú', () => {
    ancho(360)
    montar()
    const dialogo = document.body.appendChild(document.createElement('div'))
    dialogo.setAttribute('role', 'alertdialog')
    deslizar(screen.getByText('contenido'), [120, 300], [240, 300])

    expect(abierto()).toBe(false)
    dialogo.remove()
  })

  it('en escritorio el gesto no hace nada', () => {
    montar()
    deslizar(screen.getByText('contenido'), [120, 300], [240, 300])

    expect(abierto()).toBe(false)
  })
})
