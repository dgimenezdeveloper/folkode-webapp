/**
 * @jest-environment node
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import FinancesPage from '@/app/admin/finanzas/page'

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn().mockResolvedValue({ accessToken: 'token' }) }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: null }) }))
jest.mock('@/app/admin/finanzas/DeleteTransactionButton', () => () => null)

it('finanzas muestra un solo aviso cuando la sesión venció (#219)', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) })

  const salida = renderToStaticMarkup(await FinancesPage({ searchParams: Promise.resolve({}) }))

  expect(salida.match(/role="alert"/g)).toHaveLength(1)
  expect(salida).toContain('Tu sesión venció')
})
