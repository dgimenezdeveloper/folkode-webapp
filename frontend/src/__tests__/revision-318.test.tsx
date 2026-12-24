// Hallazgos de la revisión del PR #318 (#229).
import React from 'react'
import { act, render, screen } from '@testing-library/react'
import FinancesPage from '@/app/admin/finanzas/page'
import NewTransactionPage from '@/app/admin/finanzas/nueva/page'
import EditTransactionPage from '@/app/admin/finanzas/[id]/editar/page'
import { auth } from '@/lib/auth/auth'

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: { accessToken: 'token' } }) }))
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }))
jest.mock('@/app/admin/finanzas/DeleteTransactionButton', () => () => null)

const responder = (cuerpo: unknown) => ({ ok: true, status: 200, json: async () => cuerpo }) as Response

// La API pagina los proyectos a 10; el undécimo solo aparece en /options.
const proyectos = Array.from({ length: 11 }, (_, i) => ({ id: `p${i + 1}`, title: `Proyecto ${i + 1}` }))

beforeEach(() => {
  ;(auth as jest.Mock).mockResolvedValue({ accessToken: 'token' })
  global.fetch = jest.fn(async (url: string) => {
    if (url.endsWith('/api/projects/options')) return responder(proyectos)
    if (url.includes('/api/projects')) return responder({ data: proyectos.slice(0, 10) })
    if (url.includes('/api/transactions/t1')) {
      return responder({ id: 't1', type: 'INCOME', amount: 1, description: 'x', date: '2026-01-01', projectId: 'p11' })
    }
    return responder([])
  }) as jest.Mock
})

function buscarFormulario(nodo: React.ReactNode): React.ReactElement | undefined {
  for (const hijo of React.Children.toArray(nodo)) {
    if (!React.isValidElement<{ children?: React.ReactNode }>(hijo)) continue
    if (hijo.type === 'form') return hijo
    const dentro = buscarFormulario(hijo.props.children)
    if (dentro) return dentro
  }
}

// Se devuelve con su contenedor para que React conserve o descarte el formulario como en la página.
const formulario = async (params: Record<string, string>) => (
  <div>{buscarFormulario(await FinancesPage({ searchParams: Promise.resolve(params) }))}</div>
)

it('[RV318-I1] limpiar filtros vacía los campos del formulario', async () => {
  const { rerender } = render(await formulario({ search: 'Figma', type: 'EXPENSE' }))

  rerender(await formulario({}))

  expect(screen.getByLabelText<HTMLInputElement>('Buscar transacciones').value).toBe('')
  expect(screen.getByLabelText<HTMLSelectElement>('Filtrar por tipo').value).toBe('')
})

it('[RV318-I2] el alta de una transacción ofrece todos los proyectos', async () => {
  render(<NewTransactionPage />)

  expect(await screen.findByRole('option', { name: 'Proyecto 11' })).toBeTruthy()
})

it('[RV318-I2] la edición conserva el proyecto de la transacción', async () => {
  const params = Promise.resolve({ id: 't1' })
  await act(async () => {
    render(
      <React.Suspense fallback={null}>
        <EditTransactionPage params={params} />
      </React.Suspense>,
    )
  })

  expect((await screen.findByLabelText<HTMLSelectElement>('Proyecto relacionado')).value).toBe('p11')
})

it('[RV318-M4] el rango de fechas de la URL se conserva al filtrar y se puede limpiar', async () => {
  const pagina = await FinancesPage({ searchParams: Promise.resolve({ from: '2026-01-01', to: '2026-02-01' }) })

  const { container } = render(<div>{buscarFormulario(pagina)}</div>)

  expect(container.querySelector<HTMLInputElement>('input[name=from]')?.value).toBe('2026-01-01')
  expect(container.querySelector<HTMLInputElement>('input[name=to]')?.value).toBe('2026-02-01')
  expect(screen.getByRole('link', { name: 'Limpiar filtros' })).toBeTruthy()
})
