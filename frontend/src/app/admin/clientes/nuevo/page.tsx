'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { ArrowLeft, Save, Loader2, User, Mail, Phone, Globe, Briefcase } from 'lucide-react'
import { clientService } from '@/services/client.service'
import { FormErrorAlert, FieldError, useFormErrors } from '@/components/admin/FormErrors'
import { useToast } from '@/components/admin/Toast'
import { getAccessToken } from '@/lib/auth/getAccessToken'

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
      name: formData.get('name') as string,
      email: formData.get('email') as string || null,
      phone: formData.get('phone') as string || null,
      company: formData.get('company') as string || null,
      website: formData.get('website') as string || null,
      avatar: formData.get('avatar') as string || null,
      notes: formData.get('notes') as string || null,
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
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/clientes"
          className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          aria-label="Volver a clientes"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nuevo Cliente</h1>
          <p className="text-gray-600 mt-1">Agrega un nuevo cliente al sistema</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <FormErrorAlert message={errores.message} details={errores.details} />

        {/* Basic Info */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Información básica</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                Nombre completo *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  id="name"
                  name="name"
                  {...errores.fieldProps('name')}
                  required
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors truncate"
                  placeholder="Juan Pérez"
                />
              </div>
              <FieldError name="name" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="company" className="block text-sm font-medium text-gray-700 mb-2">
                Empresa
              </label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  id="company"
                  name="company"
                  {...errores.fieldProps('company')}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                  placeholder="Empresa S.A."
                />
              </div>
              <FieldError name="company" errors={errores.fieldErrors} />
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Información de contacto</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="email"
                  id="email"
                  name="email"
                  {...errores.fieldProps('email')}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                  placeholder="cliente@ejemplo.com"
                />
              </div>
              <FieldError name="email" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                Teléfono
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  {...errores.fieldProps('phone')}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                  placeholder="+54 9 11 1234-5678"
                />
              </div>
              <FieldError name="phone" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="website" className="block text-sm font-medium text-gray-700 mb-2">
                Sitio web
              </label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="url"
                  id="website"
                  name="website"
                  {...errores.fieldProps('website')}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                  placeholder="https://ejemplo.com"
                />
              </div>
              <FieldError name="website" errors={errores.fieldErrors} />
            </div>
            <div>
              <label htmlFor="avatar" className="block text-sm font-medium text-gray-700 mb-2">
                URL de avatar
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="url"
                  id="avatar"
                  name="avatar"
                  {...errores.fieldProps('avatar')}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                  placeholder="https://ejemplo.com/avatar.jpg"
                />
              </div>
              <FieldError name="avatar" errors={errores.fieldErrors} />
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Notas adicionales</h2>
          <textarea
            id="notes"
            name="notes"
            {...errores.fieldProps('notes')}
            rows={4}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-colors resize-none"
            placeholder="Cualquier información adicional sobre el cliente..."
          />
          <FieldError name="notes" errors={errores.fieldErrors} />
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-4">
          <Link
            href="/admin/clientes"
            className="px-6 py-2.5 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-medium"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary-600 disabled:bg-primary/50 transition-colors font-medium flex items-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Crear cliente
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
