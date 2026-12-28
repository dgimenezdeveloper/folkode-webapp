'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { Save, Loader2, DollarSign, Calendar } from 'lucide-react'
import { TransactionType } from '@/lib/db/types'
import { transactionService } from '@/services/transactions.service'
import { projectService, type ProjectOption } from '@/services/project.service'
import { completarCliente } from '../completarCliente'
import { clientService } from '@/services/client.service'
import { FormErrorAlert, FieldError, useFormErrors } from '@/components/admin/FormErrors'
import { useToast } from '@/components/admin/Toast'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { PageHeader } from '@/components/admin/PageHeader'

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

export default function NewTransactionPage() {
  const router = useRouter()
  const { success } = useToast()
  const { data: session } = useSession()
  const token = getAccessToken(session)

  const [isLoading, setIsLoading] = useState(false)
  const errores = useFormErrors()
  const clienteCompletado = useRef('')
  const [projects, setProjects] = useState<ProjectOption[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [transactionType, setTransactionType] = useState<TransactionType>(TransactionType.INCOME)

  useEffect(() => {
    if (!token) return

    Promise.all([
      projectService.getProjectOptions(token),
      clientService.getClients(token)
    ]).then(([projectsData, clientsData]) => {
      setProjects(projectsData)
      setClients(clientsData)
    }).catch(console.error)
  }, [token])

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
      await transactionService.createTransaction(data, token)

      success('Transacción creada correctamente')
      router.push('/admin/finanzas')
      router.refresh()
    } catch (error) {
      console.error('Error creating transaction:', error)
      errores.showError(error, 'Error al crear la transacción')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Nueva Transacción"
        description="Registra un nuevo ingreso o gasto"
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
              className={`relative flex flex-col items-center p-4 border-2 rounded-md cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-brand-moss truncate ${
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
              <span className="text-sm text-text-muted mt-1 truncate">Dinero que entra</span>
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
              <span className="text-sm text-text-muted mt-1 truncate">Dinero que sale</span>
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
                className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                placeholder="Ej: Pago por desarrollo de landing page"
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
                  className="w-full pl-8 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="0.00"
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
                  defaultValue={new Date().toISOString().split('T')[0]}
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
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">Relaciones (opcional)</h2>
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
                <span>Crear transacción</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
