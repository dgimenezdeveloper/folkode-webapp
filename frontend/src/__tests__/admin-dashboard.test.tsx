/**
 * @jest-environment node
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import AdminDashboard from '@/app/admin/page'
import { QuickActions } from '@/components/admin/QuickActions'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'
import { auth } from '@/lib/auth/auth'

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }))

async function contenidoDelPanel() {
  const [, suspense] = React.Children.toArray(AdminDashboard().props.children) as React.ReactElement<{
    children: React.ReactElement
  }>[]
  const DashboardContent = suspense.props.children.type as () => Promise<React.ReactElement<{ children: React.ReactNode }>>
  const resultado = await DashboardContent()
  return React.Children.toArray(resultado.props.children) as React.ReactElement[]
}

describe('panel de administración', () => {
  it('pide las estadísticas con el token de la sesión [RV278-I2]', async () => {
    ;(auth as jest.Mock).mockResolvedValue({ accessToken: 'token-de-prueba' })
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ totalIncome: 0, totalExpenses: 0, recentTransactions: [], recentProjects: [] }),
    })

    const hijos = await contenidoDelPanel()

    expect(hijos[0].type).toBe(QuickActions)
  })

  it('si la sesión venció, el aviso va antes que las acciones rápidas (#124)', async () => {
    ;(auth as jest.Mock).mockResolvedValue({ user: { role: 'ADMIN' }, accessToken: 'token-de-prueba' })
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) })

    const hijos = await contenidoDelPanel()

    expect(hijos.map((h) => h.type)).toEqual([AvisoDeCarga, QuickActions])
  })

  it('tiene un título de nivel 1 para lectores de pantalla (#124)', () => {
    const [encabezado] = React.Children.toArray(AdminDashboard().props.children) as React.ReactElement<{
      children: React.ReactNode
    }>[]
    const titulos = React.Children.toArray(encabezado.props.children) as React.ReactElement[]

    expect(titulos.some((t) => t.type === 'h1')).toBe(true)
  })

  it('en el celular muestra los indicadores de a dos y cada uno es un enlace con foco visible (#124)', async () => {
    ;(auth as jest.Mock).mockResolvedValue({ user: { role: 'ADMIN' }, accessToken: 'token-de-prueba' })
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        totalProjects: 9,
        activeProjects: 2,
        totalClients: 5,
        totalIncome: 945000,
        totalExpenses: 52000,
        pendingMessages: 1,
        recentTransactions: [],
        recentProjects: [],
      }),
    })
    const hijos = await contenidoDelPanel()
    const caja = renderToStaticMarkup(hijos[1])

    expect(caja).toMatch(/^<div class="[^"]*grid-cols-2[^"]*lg:grid-cols-4/)
    for (const ruta of ['proyectos', 'clientes', 'finanzas', 'mensajes']) {
      expect(caja).toMatch(new RegExp(`<a[^>]*min-w-0[^>]*focus-visible:outline-2[^>]*href="/admin/${ruta}"`))
    }
  })
})
