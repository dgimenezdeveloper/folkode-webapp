/**
 * @jest-environment node
 */
import React from 'react'
import AdminDashboard from '@/app/admin/page'
import { QuickActions } from '@/components/admin/QuickActions'
import { auth } from '@/lib/auth/auth'

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }))

describe('panel de administración', () => {
  it('pide las estadísticas con el token de la sesión [RV278-I2]', async () => {
    ;(auth as jest.Mock).mockResolvedValue({ accessToken: 'token-de-prueba' })
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ totalIncome: 0, totalExpenses: 0, recentTransactions: [], recentProjects: [] }),
    })

    const [, suspense] = React.Children.toArray(AdminDashboard().props.children) as React.ReactElement<{
      children: React.ReactElement
    }>[]
    const contenido = suspense.props.children.type as () => Promise<unknown>
    await contenido()

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/stats'),
      expect.objectContaining({ cache: 'no-store', headers: { Authorization: 'Bearer token-de-prueba' } }),
    )
  })

  it('ubica las acciones rápidas al principio del contenido del panel (#124)', async () => {
    ;(auth as jest.Mock).mockResolvedValue({ user: { role: 'ADMIN' }, accessToken: 'token-de-prueba' })
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        totalProjects: 0,
        activeProjects: 0,
        totalClients: 0,
        totalIncome: 0,
        totalExpenses: 0,
        pendingMessages: 0,
        recentTransactions: [],
        recentProjects: [],
      }),
    })

    const [, suspense] = React.Children.toArray(AdminDashboard().props.children) as React.ReactElement<{
      children: React.ReactElement
    }>[]
    const DashboardContent = suspense.props.children.type as () => Promise<React.ReactElement<{ children: React.ReactNode }>>
    const resultado = await DashboardContent()
    const hijos = React.Children.toArray(resultado.props.children) as React.ReactElement[]

    expect(hijos[0].type).toBe(QuickActions)
  })
})