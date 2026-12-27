import React from 'react'
import fs from 'node:fs'
import path from 'node:path'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ToastProvider } from '@/components/admin/Toast'
import DeleteClientButton from '@/app/admin/clientes/DeleteClientButton'
import DeleteProjectButton from '@/app/admin/proyectos/DeleteProjectButton'
import DeleteTransactionButton from '@/app/admin/finanzas/DeleteTransactionButton'
import { projectService } from '@/services/project.service'
import { transactionService } from '@/services/transactions.service'
import NewClientPage from '@/app/admin/clientes/nuevo/page'
import { clientService } from '@/services/client.service'

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: { accessToken: 'token' } }) }))
jest.mock('@/services/client.service', () => ({
  clientService: { deleteClient: jest.fn(), createClient: jest.fn() },
}))

jest.mock('@/services/project.service', () => ({ projectService: { deleteProject: jest.fn() } }))
jest.mock('@/services/transactions.service', () => ({ transactionService: { deleteTransaction: jest.fn() } }))

const borrados = [
  {
    nombre: 'proyecto',
    boton: <DeleteProjectButton projectId="p1" projectTitle="Web" />,
    abrir: 'Eliminar proyecto Web',
    servicio: () => projectService.deleteProject as jest.Mock,
    aviso: 'Proyecto eliminado correctamente',
  },
  {
    nombre: 'transacción',
    boton: <DeleteTransactionButton transactionId="t1" transactionDescription="Hosting" />,
    abrir: 'Eliminar transacción Hosting',
    servicio: () => transactionService.deleteTransaction as jest.Mock,
    aviso: 'Transacción eliminada correctamente',
  },
]

const conToasts = (nodo: React.ReactElement) => render(<ToastProvider>{nodo}</ToastProvider>)

function borrar() {
  fireEvent.click(screen.getByRole('button', { name: 'Eliminar cliente Ana' }))
  fireEvent.click(screen.getByRole('button', { name: /^eliminar$/i }))
}

describe('toasts del admin (#239)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('un borrado exitoso muestra un toast', async () => {
    conToasts(<DeleteClientButton clientId="c1" clientName="Ana" />)
    borrar()

    expect(await screen.findByRole('status')).toHaveTextContent('Cliente eliminado correctamente')
  })

  it('un borrado fallido se anuncia una sola vez, dentro del diálogo', async () => {
    ;(clientService.deleteClient as jest.Mock).mockRejectedValueOnce(new Error('Tiene proyectos asociados'))
    conToasts(<DeleteClientButton clientId="c1" clientName="Ana" />)
    borrar()

    await waitFor(() => expect(screen.getAllByRole('alert').length).toBeGreaterThan(0))
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.getByRole('alertdialog')).toContainElement(screen.getByRole('alert'))
  })

  it.each(borrados)('borrar un $nombre avisa el éxito con un toast', async ({ boton, abrir, aviso }) => {
    conToasts(boton)
    fireEvent.click(screen.getByRole('button', { name: abrir }))
    fireEvent.click(screen.getByRole('button', { name: /^eliminar$/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(aviso)
  })

  it.each(borrados)('si falla borrar un $nombre, hay un solo aviso', async ({ boton, abrir, servicio }) => {
    servicio().mockRejectedValueOnce(new Error('No se pudo'))
    conToasts(boton)
    fireEvent.click(screen.getByRole('button', { name: abrir }))
    fireEvent.click(screen.getByRole('button', { name: /^eliminar$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo')
    expect(screen.getAllByRole('alert')).toHaveLength(1)
  })

  it('el diálogo de cliente no promete desvincular proyectos', () => {
    conToasts(<DeleteClientButton clientId="c1" clientName="Ana" />)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar cliente Ana' }))

    expect(screen.getByRole('alertdialog')).toHaveTextContent('no se podrá eliminar')
    expect(screen.getByRole('alertdialog')).not.toHaveTextContent('se desvinculará')
  })

  it('crear un cliente muestra un toast', async () => {
    ;(clientService.createClient as jest.Mock).mockResolvedValueOnce({ id: 'c2' })
    conToasts(<NewClientPage />)
    fireEvent.submit(document.querySelector('form')!)

    expect(await screen.findByRole('status')).toHaveTextContent('Cliente creado correctamente')
  })

  it.each([
    'clientes/nuevo/page.tsx',
    'clientes/[id]/editar/page.tsx',
    'finanzas/nueva/page.tsx',
    'finanzas/[id]/editar/page.tsx',
    'proyectos/nuevo/page.tsx',
    'proyectos/[id]/editar/page.tsx',
  ])('el formulario %s avisa el éxito', (archivo) => {
    const fuente = fs.readFileSync(path.join(process.cwd(), 'src/app/admin', archivo), 'utf8')
    expect(fuente).toMatch(/success\(['"][^'"]+ correctamente['"]\)/)
  })
})
