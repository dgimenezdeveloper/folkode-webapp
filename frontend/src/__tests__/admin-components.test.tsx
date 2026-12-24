import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { ToastProvider, useToast } from '@/components/admin/Toast'
import { DataTable } from '@/components/admin/DataTable'
import { FormField } from '@/components/admin/FormField'
import { EmptyState } from '@/components/admin/EmptyState'
import { PageHeader } from '@/components/admin/PageHeader'
import { Folder, Plus } from 'lucide-react'

describe('ConfirmDialog (#239)', () => {
  it('no renderiza nada cuando isOpen es false', () => {
    render(
      <ConfirmDialog
        isOpen={false}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
        title="Confirmar"
        description="¿Seguro?"
      />,
    )
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('cumple accesibilidad: role alertdialog, aria-modal, aria-labelledby y aria-describedby', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
        title="Eliminar cliente"
        description="Esta acción no se puede deshacer"
      />,
    )
    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAttribute('aria-labelledby', 'confirm-dialog-title')
    expect(dialog).toHaveAttribute('aria-describedby', 'confirm-dialog-description')
    expect(screen.getByText('Eliminar cliente')).toBeInTheDocument()
    expect(screen.getByText('Esta acción no se puede deshacer')).toBeInTheDocument()
  })

  it('cierra con la tecla Escape', () => {
    const onClose = jest.fn()
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={onClose}
        onConfirm={jest.fn()}
        title="Eliminar"
        description="¿Seguro?"
      />,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('ejecuta onConfirm al hacer clic en el botón de confirmación', () => {
    const onConfirm = jest.fn()
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={jest.fn()}
        onConfirm={onConfirm}
        title="Eliminar"
        description="¿Seguro?"
        isLoading={false}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /^eliminar$/i }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('muestra mensaje de error con role="alert" cuando se produce un fallo', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
        title="Eliminar"
        description="¿Seguro?"
        error="No se pudo eliminar el recurso"
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo eliminar el recurso')
  })
})

describe('Toast y useToast (#239)', () => {
  function TestToastConsumer() {
    const { success, error } = useToast()
    return (
      <div>
        <button onClick={() => success('Operación exitosa')}>Éxito</button>
        <button onClick={() => error('Ocurrió un error')}>Fallo</button>
      </div>
    )
  }

  it('muestra toasts de éxito y error con los roles accesibles correspondientes', async () => {
    render(
      <ToastProvider>
        <TestToastConsumer />
      </ToastProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Éxito' }))
    const toastStatus = await screen.findByRole('status')
    expect(toastStatus).toHaveTextContent('Operación exitosa')

    fireEvent.click(screen.getByRole('button', { name: 'Fallo' }))
    const toastAlert = await screen.findByRole('alert')
    expect(toastAlert).toHaveTextContent('Ocurrió un error')
  })

  it('permite cerrar el toast con su botón accesible', async () => {
    render(
      <ToastProvider>
        <TestToastConsumer />
      </ToastProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Éxito' }))
    const closeBtn = await screen.findByRole('button', { name: /cerrar notificación/i })
    fireEvent.click(closeBtn)
    await waitFor(() => {
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })
  })
})

describe('DataTable (#239)', () => {
  interface Item {
    id: string
    nombre: string
    valor: number
  }

  const columns = [
    { key: 'nombre', header: 'Nombre' },
    { key: 'valor', header: 'Valor', align: 'right' as const },
  ]
  const data: Item[] = [
    { id: '1', nombre: 'Elemento A', valor: 100 },
    { id: '2', nombre: 'Elemento B', valor: 200 },
  ]

  it('renderiza cabeceras, filas y accesibilidad de tabla', () => {
    render(
      <DataTable
        columns={columns}
        data={data}
        keyExtractor={(item) => item.id}
        caption="Lista de elementos de prueba"
      />,
    )
    expect(screen.getByText('Lista de elementos de prueba')).toHaveClass('sr-only')
    expect(screen.getByRole('columnheader', { name: 'Nombre' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Valor' })).toBeInTheDocument()
    expect(screen.getByText('Elemento A')).toBeInTheDocument()
    expect(screen.getByText('Elemento B')).toBeInTheDocument()
  })

  it('renderiza estado vacío cuando no hay datos', () => {
    render(
      <DataTable<Item>
        columns={columns}
        data={[]}
        keyExtractor={(item) => item.id}
        emptyState={<div>Sin resultados</div>}
      />,
    )
    expect(screen.getByText('Sin resultados')).toBeInTheDocument()
  })
})

describe('FormField (#239)', () => {
  it('vincula label con el id del campo y muestra asterisco obligatorio', () => {
    render(
      <FormField id="test-input" label="Nombre del cliente" required={true}>
        <input id="test-input" type="text" />
      </FormField>,
    )
    const label = screen.getByText(/nombre del cliente/i)
    expect(label).toHaveAttribute('for', 'test-input')
    expect(screen.getByText('*')).toHaveAttribute('aria-hidden', 'true')
  })

  it('muestra mensaje de error con role="alert" cuando se provee', () => {
    render(
      <FormField id="test-input" label="Email" error="Email inválido">
        <input id="test-input" type="email" />
      </FormField>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Email inválido')
  })
})

describe('EmptyState (#239)', () => {
  it('renderiza título, descripción y botón de acción', () => {
    render(
      <EmptyState
        icon={Folder}
        title="No hay proyectos"
        description="Empieza creando un nuevo proyecto para Folkode."
        action={{ label: 'Crear proyecto', href: '/admin/proyectos/nuevo', icon: Plus }}
      />,
    )
    expect(screen.getByRole('heading', { name: 'No hay proyectos' })).toBeInTheDocument()
    expect(
      screen.getByText('Empieza creando un nuevo proyecto para Folkode.'),
    ).toBeInTheDocument()
    const link = screen.getByRole('link', { name: /crear proyecto/i })
    expect(link).toHaveAttribute('href', '/admin/proyectos/nuevo')
  })
})

describe('PageHeader (#239)', () => {
  it('renderiza título con tipografía font-display, enlace de retorno y acciones', () => {
    render(
      <PageHeader
        title="Proyectos"
        description="Gestión general"
        backHref="/admin"
        backLabel="Volver al panel"
      >
        <button>Acción Extra</button>
      </PageHeader>,
    )
    const h1 = screen.getByRole('heading', { level: 1, name: 'Proyectos' })
    expect(h1).toHaveClass('font-display')
    expect(screen.getByRole('link', { name: 'Volver al panel' })).toHaveAttribute(
      'href',
      '/admin',
    )
    expect(screen.getByText('Acción Extra')).toBeInTheDocument()
  })
})