'use client'

import { useState, useEffect, use, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { Save, Loader2, DollarSign, Calendar } from 'lucide-react'
import { TransactionType, Transaction } from '@/lib/db/types'
import { transactionService } from '@/services/transactions.service'
import { projectService, type ProjectOption } from '@/services/project.service'
import { completarCliente } from '../../completarCliente'
import { clientService } from '@/services/client.service'
import { FormErrorAlert, FieldError, useFormErrors } from '@/components/admin/FormErrors'
import { useToast } from '@/components/admin/Toast'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { PageHeader } from '@/components/admin/PageHeader'
import { ApiError } from '@/services/api'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'

interface Client {
  id: string
  name: string
}

const commonCategories = [
  'Desarrollo web',
  'Diseño',
  'Hosting',
  'Dominio',
  'Mantenimiento',
  'Consultoría',
  'Marketing',
  'Herramientas',
  'Software',
  'Hardware',
  'Impuestos',
  'Servicios',
  'Otros'
]

export default function EditTransactionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { success } = useToast()
  const { data: session } = useSession()
  const token = getAccessToken(session)

  const [isLoading, setIsLoading] = useState(false)
  const errores = useFormErrors()
  const clienteCompletado = useRef('')
  const [isFetching, setIsFetching] = useState(true)
  // Solo un 404 es «no existe»; cualquier otra falla de carga se avisa como error.
  const [falla, setFalla] = useState<{ status?: number } | null>(null)
  const [projects, setProjects] = useState<ProjectOption[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [transaction, setTransaction] = useState<Transaction | null>(null)
  const [transactionType, setTransactionType] = useState<TransactionType>(TransactionType.INCOME)

  useEffect(() => {
    if (!token) return

    Promise.all([
      projectService.getProjectOptions(token),
      clientService.getClients(token),
      transactionService.getTransactionById(id, token)
    ]).then(([projectsData, clientsData, transactionData]) => {
      setProjects(projectsData)
      setClients(clientsData)
      setTransaction(transactionData)
      // Si el cliente guardado es el del proyecto, se quita al pasar a uno sin cliente.
      const delProyecto = projectsData.find((p) => p.id === transactionData.projectId)?.clientId
      if (delProyecto && delProyecto === transactionData.clientId) clienteCompletado.current = delProyecto
      setTransactionType(transactionData.type)
      setIsFetching(false)
    }).catch((error) => {
      console.error('Error fetching data:', error)
      const status = error instanceof ApiError ? error.status : undefined
      if (status !== 404) setFalla({ status })
      setIsFetching(false)
    })
  }, [id, token])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    errores.reset()
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)

    const data = {
      type: formData.get('type') as TransactionType,
      amount: parseFloat(formData.get('amount') as string),
      description: formData.get('description') as string,
      date: new Date(formData.get('date') as string),
      category: (formData.get('category') as string) || null,
      projectId: (formData.get('projectId') as string) || null,
      clientId: (formData.get('clientId') as string) || null,
    }

    try {
      await transactionService.updateTransaction(id, data, token)

      success('Transacción actualizada correctamente')
      router.push('/admin/finanzas')
      router.refresh()
    } catch (error) {
      console.error('Error updating transaction:', error)
      errores.showError(error, 'Error al actualizar la transacción')
    } finally {
      setIsLoading(false)
    }
  }

  if (isFetching) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-moss" aria-hidden="true" />
      </div>
    )
  }

  if (falla && !transaction) {
    return <AvisoDeCarga que="los datos de la transacción" status={falla.status} />
  }

  if (!transaction) {
    return (
      <div className="text-center py-12">
        <p className="text-text-muted">Transacción no encontrada</p>
        <Link href="/admin/finanzas" className="text-brand-moss hover:underline mt-2 inline-block">
          Volver a finanzas
        </Link>
      </div>
    )
  }

  const formatDateForInput = (dateInput: Date | string) => {
    const date = new Date(dateInput)
    return date.toISOString().split('T')[0]
  }

  return (
    <div>
      <PageHeader
        title="Editar Transacción"
        description={transaction.description}
        backHref="/admin/finanzas"
        backLabel="Volver a finanzas"
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <FormErrorAlert message={errores.message} details={errores.details} />

        {/* Type Selection */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">
            Tipo de transacción
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label
              className={`relative flex flex-col items-center p-4 border-2 rounded-md cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-brand-moss ${
                transactionType === 'INCOME'
                  ? 'border-status-success bg-status-success/10'
                  : 'border-border-subtle bg-surface-elevated hover:border-border-default'
              }`}
            >
              <input
                type="radio"
                name="type"
                value="INCOME"
                checked={transactionType === 'INCOME'}
                onChange={(e) => setTransactionType(e.target.value as TransactionType)}
                className="sr-only"
              />
              <div
                className={`p-3 rounded-full mb-2 ${
                  transactionType === 'INCOME'
                    ? 'bg-status-success/20 text-status-success'
                    : 'bg-surface text-text-muted'
                }`}
              >
                <DollarSign className="w-6 h-6" aria-hidden="true" />
              </div>
              <span
                className={`font-medium ${
                  transactionType === 'INCOME' ? 'text-status-success' : 'text-text-primary'
                }`}
              >
                Ingreso
              </span>
            </label>

            <label
              className={`relative flex flex-col items-center p-4 border-2 rounded-md cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-brand-moss ${
                transactionType === 'EXPENSE'
                  ? 'border-status-error bg-status-error/10'
                  : 'border-border-subtle bg-surface-elevated hover:border-border-default'
              }`}
            >
              <input
                type="radio"
                name="type"
                value="EXPENSE"
                checked={transactionType === 'EXPENSE'}
                onChange={(e) => setTransactionType(e.target.value as TransactionType)}
                className="sr-only"
              />
              <div
                className={`p-3 rounded-full mb-2 ${
                  transactionType === 'EXPENSE'
                    ? 'bg-status-error/20 text-status-error'
                    : 'bg-surface text-text-muted'
                }`}
              >
                <DollarSign className="w-6 h-6" aria-hidden="true" />
              </div>
              <span
                className={`font-medium ${
                  transactionType === 'EXPENSE' ? 'text-status-error' : 'text-text-primary'
                }`}
              >
                Gasto
              </span>
            </label>
          </div>
        </div>

        {/* Details */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">Detalles</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label htmlFor="description" className="block text-sm font-medium text-text-secondary mb-2">
                Descripción *
              </label>
              <input
                type="text"
                id="description"
                name="description"
                {...errores.fieldProps('description')}
                required
                defaultValue={transaction.description}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              />
              <FieldError name="description" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="amount" className="block text-sm font-medium text-text-secondary mb-2">
                Monto (ARS) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">$</span>
                <input
                  type="number"
                  id="amount"
                  name="amount"
                  {...errores.fieldProps('amount')}
                  required
                  min="0"
                  step="0.01"
                  defaultValue={transaction.amount}
                  className="w-full pl-8 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                />
              </div>
              <FieldError name="amount" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="date" className="block text-sm font-medium text-text-secondary mb-2">
                Fecha *
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden="true" />
                <input
                  type="date"
                  id="date"
                  name="date"
                  {...errores.fieldProps('date')}
                  required
                  defaultValue={formatDateForInput(transaction.date)}
                  className="[color-scheme:dark] w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                />
              </div>
              <FieldError name="date" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-text-secondary mb-2">
                Categoría
              </label>
              <select
                id="category"
                name="category"
                {...errores.fieldProps('category')}
                defaultValue={transaction.category || ''}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              >
                <option value="" className="bg-surface-elevated text-text-primary">Seleccionar categoría</option>
                {commonCategories.map((cat) => (
                  <option key={cat} value={cat} className="bg-surface-elevated text-text-primary">
                    {cat}
                  </option>
                ))}
              </select>
              <FieldError name="category" errors={errores.fieldErrors} />
            </div>
          </div>
        </div>

        {/* Relations */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">Relaciones</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="projectId" className="block text-sm font-medium text-text-secondary mb-2">
                Proyecto relacionado
              </label>
              <select
                id="projectId"
                name="projectId"
                {...errores.fieldProps('projectId')}
                onChange={(e) => {
                  clienteCompletado.current = completarCliente(e.target, projects, clienteCompletado.current)
                  errores.clearFieldError('clientId')
                }}
                defaultValue={transaction.projectId || ''}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              >
                <option value="" className="bg-surface-elevated text-text-primary">Sin proyecto</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id} className="bg-surface-elevated text-text-primary">
                    {project.title}
                  </option>
                ))}
              </select>
              <FieldError name="projectId" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="clientId" className="block text-sm font-medium text-text-secondary mb-2">
                Cliente relacionado
              </label>
              <select
                id="clientId"
                name="clientId"
                {...errores.fieldProps('clientId')}
                defaultValue={transaction.clientId || ''}
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              >
                <option value="" className="bg-surface-elevated text-text-primary">Sin cliente</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id} className="bg-surface-elevated text-text-primary">
                    {client.name}
                  </option>
                ))}
              </select>
              <FieldError name="clientId" errors={errores.fieldErrors} />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-4">
          <Link
            href="/admin/finanzas"
            className="btn btn-outline text-sm"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary text-sm cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Save className="w-5 h-5" aria-hidden="true" />
                <span>Guardar cambios</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
