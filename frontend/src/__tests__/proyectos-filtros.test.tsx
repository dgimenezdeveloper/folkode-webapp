import { act, fireEvent, render, screen } from '@testing-library/react'
import ProjectsFilters from '@/app/admin/proyectos/ProjectsFilters'

const replace = jest.fn()
// Como en Next, el router es siempre el mismo objeto.
const router = { replace }
let query = new URLSearchParams()

jest.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => query,
}))

const ir = (url: string) => {
  window.history.replaceState(null, '', `/admin/proyectos${url}`)
  query = new URLSearchParams(url)
}
const esperar = () => act(() => { jest.advanceTimersByTime(500) })
const campo = () => screen.getByPlaceholderText<HTMLInputElement>('Buscar proyectos o clientes...')

describe('búsqueda del listado de proyectos (#307)', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    replace.mockClear()
  })
  afterEach(() => jest.useRealTimers())

  it('muestra la búsqueda de la URL y no la reescribe', () => {
    ir('?search=congreso')
    render(<ProjectsFilters />)
    esperar()
    expect(campo().value).toBe('congreso')
    expect(replace).not.toHaveBeenCalled()
  })

  it('al escribir actualiza la URL y vuelve a la primera página', () => {
    ir('?page=2')
    render(<ProjectsFilters />)
    fireEvent.change(campo(), { target: { value: 'web' } })
    esperar()
    expect(replace).toHaveBeenCalledWith('?search=web')
  })

  it('un espacio de más no saca a quien cambia de página', () => {
    ir('')
    const { rerender } = render(<ProjectsFilters />)
    fireEvent.change(campo(), { target: { value: 'web ' } })
    esperar()
    replace.mockClear()
    ir('?search=web&page=2')
    rerender(<ProjectsFilters />)
    esperar()
    expect(campo().value).toBe('web ')
    expect(replace).not.toHaveBeenCalled()
  })

  it('si la URL cambia desde afuera, el campo la sigue', () => {
    ir('?search=congreso')
    const { rerender } = render(<ProjectsFilters />)
    ir('')
    rerender(<ProjectsFilters />)
    esperar()
    expect(campo().value).toBe('')
    expect(replace).not.toHaveBeenCalled()
  })

  it('no pisa lo que se sigue escribiendo cuando llega la URL anterior', () => {
    ir('')
    const { rerender } = render(<ProjectsFilters />)
    fireEvent.change(campo(), { target: { value: 'con' } })
    esperar()
    fireEvent.change(campo(), { target: { value: 'congre' } })
    ir('?search=con')
    rerender(<ProjectsFilters />)
    expect(campo().value).toBe('congre')
  })

  const categoria = () => screen.getAllByRole('combobox')[0]
  const estado = () => screen.getAllByRole('combobox')[1]

  it('cambiar un filtro mientras carga la búsqueda no la descarta', () => {
    ir('')
    render(<ProjectsFilters />)
    fireEvent.change(campo(), { target: { value: 'web' } })
    esperar()
    fireEvent.change(categoria(), { target: { value: 'WEB' } })
    expect(replace).toHaveBeenLastCalledWith('?search=web&category=WEB')
  })

  it('buscar mientras carga un filtro no lo descarta', () => {
    ir('')
    render(<ProjectsFilters />)
    fireEvent.change(estado(), { target: { value: 'PAUSED' } })
    fireEvent.change(categoria(), { target: { value: 'WEB' } })
    fireEvent.change(campo(), { target: { value: 'web' } })
    esperar()
    expect(replace).toHaveBeenLastCalledWith('?status=PAUSED&category=WEB&search=web')
  })

  it('si la URL cambia sin la búsqueda pendiente, la vuelve a aplicar', () => {
    ir('')
    const { rerender } = render(<ProjectsFilters />)
    fireEvent.change(campo(), { target: { value: 'web' } })
    esperar()
    replace.mockClear()
    ir('?page=2')
    rerender(<ProjectsFilters />)
    esperar()
    expect(replace).toHaveBeenLastCalledWith('?search=web')
  })

  it('cada filtro tiene nombre accesible y el buscador muestra el foco', () => {
    ir('')
    render(<ProjectsFilters />)
    expect(screen.getByLabelText('Buscar proyectos / clientes:')).toBe(campo())
    expect(screen.getByLabelText('Filtrar por categoría:')).toBe(categoria())
    expect(screen.getByLabelText('Filtrar por estado:')).toBe(estado())
    expect(screen.getByLabelText('Fecha desde:')).toHaveAttribute('type', 'date')
    expect(campo().className).toContain('focus-visible:ring-2')
  })
})
