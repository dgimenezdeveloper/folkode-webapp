'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Mail, Phone, CheckCircle2, AlertCircle, Loader2, Send } from 'lucide-react'
import { contactService } from '@/services/contact.service'
import { ApiError } from '@/services/api'
import { EMAIL_DE_CONTACTO } from '@/lib/contacto'
import { textos, type Textos } from '@/content/textos'
import type { Locale } from '@/i18n/rutas'

const esquema = (v: Textos['contacto']['validacion']) =>
  z.object({
    name: z.string().trim().min(2, v.nombreCorto).max(100, v.nombreLargo),
    email: z.string().trim().email(v.correoInvalido).max(254, v.correoLargo),
    phone: z.string().trim().max(30, v.telefonoLargo).optional(),
    company: z.string().trim().max(100, v.empresaLarga).optional(),
    message: z.string().trim().min(10, v.mensajeCorto).max(5000, v.mensajeLargo),
    // Campo trampa contra bots: está oculto y una persona nunca lo completa.
    website: z.string().optional(),
  })

type ContactFormData = z.infer<ReturnType<typeof esquema>>
type Campo = 'name' | 'email' | 'phone' | 'company' | 'message'

const CAMPOS: Campo[] = ['name', 'email', 'phone', 'company', 'message']
const claseDeCampo = (conError: boolean, extra = '') =>
  `w-full min-h-11 px-4 py-2.5 rounded-md bg-[var(--color-bg-elevated)] border text-[var(--color-text-primary)] text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-green)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg-surface)] transition-colors ${extra} ${
    conError ? 'border-red-500' : 'border-[var(--color-border-subtle)] focus:border-[var(--color-brand-green)]'
  }`

export default function Contact({ locale = 'es' }: { locale?: Locale }) {
  const t = textos(locale).contacto
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [submitError, setSubmitError] = useState(t.error)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(esquema(t.validacion)),
  })

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true)
    setSubmitStatus('idle')

    try {
      await contactService.sendMessage({
        ...data,
        phone: data.phone || undefined,
        company: data.company || undefined,
      })
      setSubmitStatus('success')
      reset()
    } catch (error) {
      // Si el backend respondió, se muestra su mensaje (viene en español: en inglés se reemplaza
      // por uno propio); si falló la red, el aviso con el correo.
      const delBackend = error instanceof ApiError ? error : null
      const enIngles = delBackend?.status === 429 ? t.demasiados : t.error
      setSubmitError(!delBackend ? t.error : locale === 'es' ? delBackend.message : enIngles)
      if (error instanceof ApiError) {
        for (const detalle of error.details ?? []) {
          if (CAMPOS.includes(detalle.field as Campo)) {
            setError(detalle.field as Campo, { message: locale === 'es' ? detalle.message : t.validacion.revisar })
          }
        }
      }
      setSubmitStatus('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const describir = (campo: Campo) => ({
    'aria-invalid': errors[campo] ? true : undefined,
    'aria-describedby': errors[campo] ? `${campo}-error` : undefined,
  })

  const errorDe = (campo: Campo) =>
    errors[campo] && (
      <p id={`${campo}-error`} className="text-xs text-red-400 mt-1 flex items-center gap-1">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {errors[campo]?.message}
      </p>
    )

  const etiqueta = 'block text-xs font-semibold text-[var(--color-text-primary)] uppercase tracking-wider mb-2'

  return (
    <section id="contacto" className="py-20 bg-[var(--color-bg-base)]">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="grid lg:grid-cols-12 gap-10">

          {/* Lado izquierdo: Información de contacto */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase mb-2 block">
                {t.antetitulo}
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[var(--color-text-primary)] mb-4">
                {t.titulo}
              </h2>
              <p className="text-[var(--color-text-secondary)] text-sm sm:text-base leading-relaxed mb-8">
                {t.bajada}
              </p>

              <div className="space-y-4">
                <a
                  href={`mailto:${EMAIL_DE_CONTACTO}`}
                  className="card-clean p-4 flex items-center gap-4 hover:border-[var(--color-brand-green)] transition-colors"
                >
                  <div className="w-10 h-10 shrink-0 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[var(--color-brand-green)]">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs text-[var(--color-text-muted)] font-medium block">{t.correo}</span>
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">{EMAIL_DE_CONTACTO}</span>
                  </div>
                </a>

                {/* Único número oficial de WhatsApp en todo el sitio */}
                <a
                  href="https://wa.me/541162193426"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="card-clean p-4 flex items-center gap-4 hover:border-[var(--color-brand-green)] transition-colors"
                >
                  <div className="w-10 h-10 shrink-0 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[var(--color-brand-green)]">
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
              {t.horario}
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
                <label htmlFor="name" className={etiqueta}>
                  {t.campos.nombre} *
                </label>
                <input
                  {...register('name')}
                  {...describir('name')}
                  id="name"
                  type="text"
                  autoComplete="name"
                  placeholder={t.ejemplos.nombre}
                  className={claseDeCampo(!!errors.name)}
                />
                {errorDe('name')}
              </div>

              <div>
                <label htmlFor="email" className={etiqueta}>
                  {t.campos.correo} *
                </label>
                <input
                  {...register('email')}
                  {...describir('email')}
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={t.ejemplos.correo}
                  className={claseDeCampo(!!errors.email)}
                />
                {errorDe('email')}
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="phone" className={etiqueta}>
                    {t.campos.telefono}
                  </label>
                  <input
                    {...register('phone')}
                    {...describir('phone')}
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+54 11 1234-5678"
                    className={claseDeCampo(!!errors.phone)}
                  />
                  {errorDe('phone')}
                </div>
                <div>
                  <label htmlFor="company" className={etiqueta}>
                    {t.campos.empresa}
                  </label>
                  <input
                    {...register('company')}
                    {...describir('company')}
                    id="company"
                    type="text"
                    autoComplete="organization"
                    placeholder={t.ejemplos.empresa}
                    className={claseDeCampo(!!errors.company)}
                  />
                  {errorDe('company')}
                </div>
              </div>

              <div>
                <label htmlFor="message" className={etiqueta}>
                  {t.campos.mensaje} *
                </label>
                <textarea
                  {...register('message')}
                  {...describir('message')}
                  id="message"
                  rows={4}
                  placeholder={t.ejemplos.mensaje}
                  className={claseDeCampo(!!errors.message, 'resize-none')}
                />
                {errorDe('message')}
              </div>

              {/* Campo trampa: oculto para las personas y para los lectores de pantalla. */}
              <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                <label htmlFor="website">{t.campos.sitio}</label>
                <input {...register('website')} id="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary w-full py-3 text-sm disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    {t.enviando}
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-1" aria-hidden="true" />
                    {t.enviar}
                  </>
                )}
              </button>

              {submitStatus === 'success' && (
                <div role="status" className="p-3 rounded-md bg-green-500/10 border border-green-500/30 text-green-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.enviado}</span>
                </div>
              )}

              {submitStatus === 'error' && (
                <div role="alert" className="p-3 rounded-md bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}
            </form>
          </div>

        </div>
      </div>
    </section>
  )
}