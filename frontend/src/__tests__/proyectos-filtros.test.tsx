import { act, fireEvent, render, screen } from '@testing-library/react'
import ProjectsFilters from '@/app/admin/proyectos/ProjectsFilters'

const replace = jest.fn()
let query = new URLSearchParams()

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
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
})
