/**
 * @jest-environment node
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import FinancesPage from '@/app/admin/finanzas/page'

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn().mockResolvedValue({ accessToken: 'token' }) }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: null }) }))
jest.mock('@/app/admin/finanzas/DeleteTransactionButton', () => () => null)

it('el buscador de finanzas no se achica hasta quedar ilegible (#219)', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [] })

  const html = renderToStaticMarkup(await FinancesPage({ searchParams: Promise.resolve({}) }))

  expect(html).toContain('<form class="flex flex-col md:flex-row md:flex-wrap gap-4">')
  expect(html).toContain('<div class="flex-1 md:min-w-64 relative">')
})
