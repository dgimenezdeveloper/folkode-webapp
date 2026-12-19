'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Mail, Phone, CheckCircle2, AlertCircle, Loader2, Send } from 'lucide-react'

const contactSchema = z.object({
  name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  email: z.string().email('Ingresá un correo electrónico válido'),
  message: z.string().min(10, 'El mensaje debe tener al menos 10 caracteres'),
})

type ContactFormData = z.infer<typeof contactSchema>

export default function Contact() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
  })

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true)
    setSubmitStatus('idle')

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (response.ok) {
        setSubmitStatus('success')
        reset()
      } else {
        setSubmitStatus('error')
      }
    } catch {
      setSubmitStatus('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section id="contacto" className="py-20 bg-[var(--color-bg-base)]">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="grid lg:grid-cols-12 gap-10">

          {/* Lado izquierdo: Información de contacto */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase mb-2 block">
                Conversemos
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[var(--color-text-primary)] mb-4">
                Contacto
              </h2>
              <p className="text-[var(--color-text-secondary)] text-sm sm:text-base leading-relaxed mb-8">
                ¿Tenés una idea, un requerimiento específico o un sistema que necesitás modernizar? Escribinos y coordinemos una llamada técnica.
              </p>

              <div className="space-y-4">
                <a
                  href="mailto:contactofolkode@gmail.com"
                  className="card-clean p-4 flex items-center gap-4 hover:border-[var(--color-brand-green)] transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[var(--color-brand-green)]">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs text-[var(--color-text-muted)] font-medium block">Correo electrónico</span>
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">contactofolkode@gmail.com</span>
                  </div>
                </a>

                {/* Único número oficial de WhatsApp en todo el sitio */}
                <a
                  href="https://wa.me/541162193426"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="card-clean p-4 flex items-center gap-4 hover:border-[var(--color-brand-green)] transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[var(--color-brand-green)]">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs text-[var(--color-text-muted)] font-medium block">WhatsApp</span>
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">+54 11 6219-3426</span>
                  </div>
                </a>
              </div>
            </div>

            <p className="text-xs text-[var(--color-text-muted)] mt-8">
              Atención de consultas comerciales y técnicas de lunes a viernes.
            </p>
          </div>

          {/* Lado derecho: Formulario estructurado */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="card-clean p-6 sm:p-8 space-y-5"
              noValidate
            >
              <div>
                <label htmlFor="name" className="block text-xs font-semibold text-[var(--color-text-primary)] uppercase tracking-wider mb-2">
                  Nombre completo *
                </label>
                <input
                  {...register('name')}
                  id="name"
                  type="text"
                  placeholder="Tu nombre o empresa"
                  className={`w-full px-4 py-2.5 rounded-md bg-[var(--color-bg-elevated)] border text-[var(--color-text-primary)] text-sm focus:outline-none transition-colors ${
                    errors.name ? 'border-red-500' : 'border-[var(--color-border-subtle)] focus:border-[var(--color-brand-green)]'
                  }`}
                />
                {errors.name && (
                  <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-[var(--color-text-primary)] uppercase tracking-wider mb-2">
                  Correo electrónico *
                </label>
                <input
                  {...register('email')}
                  id="email"
                  type="email"
                  placeholder="nombre@empresa.com"
                  className={`w-full px-4 py-2.5 rounded-md bg-[var(--color-bg-elevated)] border text-[var(--color-text-primary)] text-sm focus:outline-none transition-colors ${
                    errors.email ? 'border-red-500' : 'border-[var(--color-border-subtle)] focus:border-[var(--color-brand-green)]'
                  }`}
                />
                {errors.email && (
                  <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="message" className="block text-xs font-semibold text-[var(--color-text-primary)] uppercase tracking-wider mb-2">
                  Mensaje o detalles del proyecto *
                </label>
                <textarea
                  {...register('message')}
                  id="message"
                  rows={4}
                  placeholder="Contanos qué necesitas construir o resolver..."
                  className={`w-full px-4 py-2.5 rounded-md bg-[var(--color-bg-elevated)] border text-[var(--color-text-primary)] text-sm focus:outline-none resize-none transition-colors ${
                    errors.message ? 'border-red-500' : 'border-[var(--color-border-subtle)] focus:border-[var(--color-brand-green)]'
                  }`}
                />
                {errors.message && (
                  <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.message.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary w-full py-3 text-sm disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Enviando consulta...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-1" />
                    Enviar consulta
                  </>
                )}
              </button>

              {submitStatus === 'success' && (
                <div className="p-3 rounded-md bg-green-500/10 border border-green-500/30 text-green-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Mensaje enviado correctamente. Te responderemos a la brevedad.</span>
                </div>
              )}

              {submitStatus === 'error' && (
                <div className="p-3 rounded-md bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Hubo un inconveniente al enviar tu mensaje. Podés escribirnos a contactofolkode@gmail.com</span>
                </div>
              )}
            </form>
          </div>

        </div>
      </div>
    </section>
  )
}