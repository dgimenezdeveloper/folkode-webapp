/**
 * @jest-environment node
 */
import React from 'react'
import AdminDashboard from '@/app/admin/page'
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
})
