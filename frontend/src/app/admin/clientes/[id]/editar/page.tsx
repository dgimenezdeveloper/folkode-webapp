'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { Save, Loader2, User, Mail, Phone, Globe, Briefcase } from 'lucide-react'
import { clientService } from '@/services/client.service'
import { FormErrorAlert, FieldError, useFormErrors } from '@/components/admin/FormErrors'
import { useToast } from '@/components/admin/Toast'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { PageHeader } from '@/components/admin/PageHeader'
import { ApiError } from '@/services/api'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'

interface Client {
  id: string
  firstName: string
  lastName: string
  name: string
  email: string | null
  phone: string | null
  company: string | null
  website: string | null
  avatar: string | null
  notes: string | null
}

export default function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { success } = useToast()
  const { data: session } = useSession()
  const token = getAccessToken(session)

  const [isLoading, setIsLoading] = useState(false)
  const errores = useFormErrors()
  const [isFetching, setIsFetching] = useState(true)
  // Solo un 404 es «no existe»; cualquier otra falla de carga se avisa como error.
  const [falla, setFalla] = useState<{ status?: number } | null>(null)
  const [client, setClient] = useState<Client | null>(null)

  useEffect(() => {
    if (!token) return

    clientService.getClientById(id, token)
      .then((data) => {
        setClient(data)
        setIsFetching(false)
      })
      .catch((error) => {
        console.error('Error fetching client:', error)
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
      firstName: formData.get('firstName') as string,
      lastName: formData.get('lastName') as string,
      email: (formData.get('email') as string) || null,
      phone: (formData.get('phone') as string) || null,
      company: (formData.get('company') as string) || null,
      website: (formData.get('website') as string) || null,
      avatar: (formData.get('avatar') as string) || null,
      notes: (formData.get('notes') as string) || null,
    }

    try {
      await clientService.updateClient(id, data, token)

      success('Cliente actualizado correctamente')
      router.push('/admin/clientes')
      router.refresh()
    } catch (error) {
      console.error('Error updating client:', error)
      errores.showError(error, 'Error al actualizar el cliente')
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

  if (falla && !client) {
    return <AvisoDeCarga que="los datos del cliente" status={falla.status} />
  }

  if (!client) {
    return (
      <div className="text-center py-12">
        <p className="text-text-muted">Cliente no encontrado</p>
        <Link href="/admin/clientes" className="text-brand-moss hover:underline mt-2 inline-block">
          Volver a clientes
        </Link>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Editar Cliente"
        description={client.name}
        backHref="/admin/clientes"
        backLabel="Volver a clientes"
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <FormErrorAlert message={errores.message} details={errores.details} />

        {/* Basic Info */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">Información básica</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-text-secondary mb-2">
                Nombre *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden="true" />
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  {...errores.fieldProps('firstName')}
                  required
                  defaultValue={client.firstName}
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors truncate"
                />
              </div>
              <FieldError name="firstName" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-text-secondary mb-2">
                Apellido *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden="true" />
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  {...errores.fieldProps('lastName')}
                  required
                  defaultValue={client.lastName}
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors truncate"
                />
              </div>
              <FieldError name="lastName" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="company" className="block text-sm font-medium text-text-secondary mb-2">
                Empresa
              </label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden="true" />
                <input
                  type="text"
                  id="company"
                  name="company"
                  {...errores.fieldProps('company')}
                  defaultValue={client.company || ''}
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                />
              </div>
              <FieldError name="company" errors={errores.fieldErrors} />
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">Información de contacto</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-text-secondary mb-2">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden="true" />
                <input
                  type="email"
                  id="email"
                  name="email"
                  {...errores.fieldProps('email')}
                  defaultValue={client.email || ''}
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                />
              </div>
              <FieldError name="email" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-text-secondary mb-2">
                Teléfono
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden="true" />
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  {...errores.fieldProps('phone')}
                  defaultValue={client.phone || ''}
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                />
              </div>
              <FieldError name="phone" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="website" className="block text-sm font-medium text-text-secondary mb-2">
                Sitio web
              </label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden="true" />
                <input
                  type="url"
                  id="website"
                  name="website"
                  {...errores.fieldProps('website')}
                  defaultValue={client.website || ''}
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                />
              </div>
              <FieldError name="website" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="avatar" className="block text-sm font-medium text-text-secondary mb-2">
                URL de avatar
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden="true" />
                <input
                  type="url"
                  id="avatar"
                  name="avatar"
                  {...errores.fieldProps('avatar')}
                  defaultValue={client.avatar || ''}
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                />
              </div>
              <FieldError name="avatar" errors={errores.fieldErrors} />
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6">
          <h2 className="text-lg font-display font-bold text-text-primary mb-4">Notas adicionales</h2>
          <textarea
            id="notes"
            name="notes"
            {...errores.fieldProps('notes')}
            rows={4}
            defaultValue={client.notes || ''}
            className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors resize-none"
          />
          <FieldError name="notes" errors={errores.fieldErrors} />
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-4">
          <Link
            href="/admin/clientes"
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
