'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { Save, Loader2, User, Mail, Phone, Globe, Briefcase } from 'lucide-react'
import { clientService } from '@/services/client.service'
import { FormErrorAlert, FieldError, useFormErrors } from '@/components/admin/FormErrors'
import { useToast } from '@/components/admin/Toast'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { PageHeader } from '@/components/admin/PageHeader'

export default function NewClientPage() {
  const router = useRouter()
  const { success } = useToast()
  const { data: session } = useSession()
  const token = getAccessToken(session)

  const [isLoading, setIsLoading] = useState(false)
  const errores = useFormErrors()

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
      const client = await clientService.createClient(data, token)
      success('Cliente creado correctamente')
      router.push(`/admin/clientes/${client.id}/editar`)
    } catch (error) {
      console.error('Error creating client:', error)
      errores.showError(error, 'Error al crear el cliente')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Nuevo Cliente"
        description="Agrega un nuevo cliente al sistema"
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
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors truncate"
                  placeholder="Juan"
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
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors truncate"
                  placeholder="Pérez"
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
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="Empresa S.A."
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
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="cliente@ejemplo.com"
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
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="+54 9 11 1234-5678"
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
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="https://ejemplo.com"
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
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
                  placeholder="https://ejemplo.com/avatar.jpg"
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
            className="w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors resize-none"
            placeholder="Cualquier información adicional sobre el cliente..."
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
                <span>Crear cliente</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
