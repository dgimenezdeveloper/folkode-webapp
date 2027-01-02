'use client'

import { useEffect, useState, useSyncExternalStore, Suspense } from 'react'
import Link from 'next/link'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { destinoSeguro } from '@/lib/destino'
import { browserSupportsWebAuthn } from '@simplewebauthn/browser'
import {
  activarDispositivo,
  convieneOfrecerHuella,
  entrarConHuella,
  ESPERA_DE_LA_OFERTA_MS,
  marcarAbierto,
  mensajeDeActivacion,
  noOfrecerMas,
  nombreSugerido,
  olvidarDispositivo,
  recordarDispositivo,
} from '@/lib/auth/huella'
import {
  Mail,
  Lock,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  ArrowLeft,
  Fingerprint,
} from 'lucide-react'

const sinCambios = () => () => {}

async function leerUsuarioDeSesion(): Promise<{ id?: string; role?: string; token?: string }> {
  try {
    if (typeof fetch !== 'function') return {}
    const res = await fetch('/api/auth/session', { cache: 'no-store' })
    if (!res.ok) return {}
    const { user, accessToken } = (await res.json()) ?? {}
    return {
      id: typeof user?.id === 'string' ? user.id : undefined,
      role: typeof user?.role === 'string' ? user.role : undefined,
      token: typeof accessToken === 'string' ? accessToken : undefined,
    }
  } catch {
    return {}
  }
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawCallbackUrl = searchParams.get('callbackUrl')
  const callbackUrl = destinoSeguro(rawCallbackUrl)
  const error = searchParams.get('error')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  // En el servidor no se sabe: el botón aparece en el navegador que lo admite.
  const admiteHuella = useSyncExternalStore(sinCambios, browserSupportsWebAuthn, () => false)

  const [oferta, setOferta] = useState<{ userId: string; role: string; token: string } | null>(null)

  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(
    error === 'CredentialsSignin'
      ? 'Credenciales inválidas'
      : error === 'SesionVencida'
        ? 'Tu sesión venció. Volvé a iniciar sesión.'
        : null
  )

  const validateEmail = (value: string) => {
    if (!value) return 'El correo electrónico es requerido'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Ingresa un formato válido'
    return ''
  }

  const validatePassword = (value: string) => {
    if (!value) return 'La contraseña es requerida'
    if (value.length < 6) return 'Mínimo 6 caracteres'
    return ''
  }

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setEmail(newValue)
    setEmailError(validateEmail(newValue))
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setPassword(newValue)
    setPasswordError(validatePassword(newValue))
  }

  const irAlPanel = (role?: string) => {
    // `replace`: con "Atrás" no se vuelve al aviso de sesión vencida.
    router.replace(destinoSeguro(rawCallbackUrl, role))
    router.refresh()
  }

  const entrar = async (credentialId?: string) => {
    const { id, role, token } = await leerUsuarioDeSesion()
    if (credentialId && id) recordarDispositivo({ id: credentialId, userId: id })
    marcarAbierto()

    const usaElPanel = role === 'ADMIN' || role === 'EDITOR'
    if (!credentialId && usaElPanel && id && token && (await convieneOfrecerHuella(id))) {
      setOferta({ userId: id, role, token })
      setIsLoading(false)
      return
    }
    irAlPanel(role)
  }

  // La oferta vence: al salir de esta pantalla se descarta la contraseña.
  useEffect(() => {
    if (!oferta || isLoading) return
    const espera = setTimeout(() => {
      setPassword('')
      router.replace(destinoSeguro(rawCallbackUrl, oferta.role))
      router.refresh()
    }, ESPERA_DE_LA_OFERTA_MS)
    return () => clearTimeout(espera)
  }, [oferta, isLoading, rawCallbackUrl, router])

  const activarHuella = async () => {
    if (!oferta) return
    setIsLoading(true)
    setLoginError(null)
    try {
      await activarDispositivo({ password, nombre: nombreSugerido(), token: oferta.token, userId: oferta.userId })
      irAlPanel(oferta.role)
    } catch (causa) {
      setLoginError(mensajeDeActivacion(causa))
      setIsLoading(false)
    }
  }

  const dejarParaDespues = () => {
    if (!oferta) return
    noOfrecerMas(oferta.userId)
    setIsLoading(true)
    irAlPanel(oferta.role)
  }

  const handleHuella = async () => {
    setIsLoading(true)
    setLoginError(null)
    try {
      const { id, error } = await entrarConHuella(callbackUrl)
      if (error) {
        if (error === 'huella_dada_de_baja') olvidarDispositivo()
        setLoginError(
          error === 'huella_dada_de_baja'
            ? 'Este dispositivo fue dado de baja. Entrá con tu contraseña.'
            : 'No se pudo verificar. Entrá con tu contraseña.'
        )
        setIsLoading(false)
        return
      }
      await entrar(id)
    } catch {
      setLoginError('No se completó la verificación. Probá de nuevo o entrá con tu contraseña.')
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const currentEmailError = validateEmail(email)
    const currentPasswordError = validatePassword(password)

    if (currentEmailError || currentPasswordError) {
      setEmailError(currentEmailError)
      setPasswordError(currentPasswordError)
      return
    }

    setIsLoading(true)
    setLoginError(null)

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
        // Sin esto signIn usa la URL actual y un `?error=` en ella se informa como fallo.
        redirectTo: callbackUrl,
      })

      if (result?.error) {
        setLoginError(
          result.code === 'demasiados_intentos'
            ? 'Demasiados intentos fallidos. Probá de nuevo en 15 minutos.'
            : 'Email o contraseña incorrectos'
        )
        setIsLoading(false)
        return
      }

      await entrar()
    } catch {
      setLoginError('Ocurrió un error. Intenta de nuevo.')
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-canvas px-4 sm:px-6 py-8 font-sans">
      <div className="w-full max-w-md">
        {/* Cabecera de marca */}
        <div className="text-center mb-6 sm:mb-8 flex flex-col items-center">
          <Link
            href="/"
            aria-label="Folkode - Ir al sitio principal"
            className="mb-5 inline-flex items-center justify-center rounded-sm p-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-moss"
          >
            <Image
              src="/Folkode_Logo_Normal_Black_Costado.webp"
              alt="Folkode"
              width={112}
              height={64}
              className="h-16 w-auto object-contain"
              loading="eager"
            />
          </Link>

          <span className="inline-flex items-center px-3 py-1 rounded-full border border-border-subtle bg-surface text-brand-moss text-xs font-semibold uppercase tracking-wider mb-3">
            Acceso interno
          </span>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-text-primary mb-2">
            Panel de Administración
          </h1>
          <p className="text-text-secondary text-sm">
            {oferta ? 'Ya iniciaste sesión' : 'Ingresá tus credenciales para continuar'}
          </p>
        </div>

        {/* Tarjeta del formulario */}
        <div className="bg-surface rounded-lg border border-border-subtle shadow-card p-6 sm:p-8 w-full">
          {loginError && (
            <div
              role="alert"
              className="mb-5 p-3.5 bg-status-error/10 border border-status-error/30 rounded-sm flex items-center gap-3 text-status-error"
            >
              <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <p className="text-sm font-medium text-status-error m-0">{loginError}</p>
            </div>
          )}

          {oferta ? (
            <div className="flex flex-col gap-4 text-center">
              <Fingerprint className="w-14 h-14 mx-auto text-brand-moss" aria-hidden="true" />
              <h2 className="text-lg font-display font-bold text-text-primary m-0">¿Entrar con desbloqueo del dispositivo?</h2>
              <p className="text-sm text-text-secondary m-0">
                Usá lo que ya tengas: huella, rostro, PIN, patrón o contraseña de pantalla. La app te lo pide al abrirla.
              </p>
              <button type="button" autoFocus onClick={activarHuella} disabled={isLoading} className="btn btn-primary w-full h-12 disabled:opacity-50">
                Activar desbloqueo del dispositivo
              </button>
              <button type="button" onClick={dejarParaDespues} disabled={isLoading} className="btn btn-outline w-full h-12 disabled:opacity-50">
                Ahora no
              </button>
              <p className="text-xs text-text-secondary m-0">Podés cambiarlo cuando quieras en «Seguridad».</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
              {/* Correo electrónico */}
              <div className="flex flex-col gap-2">
                <label htmlFor="email" className="text-sm font-medium text-text-secondary">
                  Correo electrónico
                </label>
                <div
                  className={`group flex items-stretch h-12 bg-surface-elevated border rounded-sm overflow-hidden transition-colors ${
                    emailError
                      ? 'border-status-error focus-within:ring-2 focus-within:ring-status-error/30'
                      : 'border-border-default hover:border-border-focus/60 focus-within:border-border-focus focus-within:ring-2 focus-within:ring-brand-moss/30'
                  }`}
                >
                  <div className="flex items-center justify-center pl-3.5 pr-3">
                    <Mail
                      className={`w-4 h-4 sm:w-5 sm:h-5 transition-colors ${
                        emailError
                          ? 'text-status-error'
                          : 'text-text-muted group-focus-within:text-brand-moss'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    autoComplete="email"
                    required
                    aria-required="true"
                    aria-invalid={!!emailError}
                    aria-describedby={emailError ? 'email-error' : undefined}
                    value={email}
                    onChange={handleEmailChange}
                    onBlur={() => setEmailError(validateEmail(email))}
                    disabled={isLoading}
                    className="autofill-oscuro flex-1 w-full h-full bg-transparent border-none outline-none focus:ring-0 text-base sm:text-sm text-text-primary placeholder:text-text-muted pr-3.5"
                    placeholder="nombre@folkode.com.ar"
                  />
                </div>
                {emailError && (
                  <p
                    id="email-error"
                    className="text-status-error text-xs flex items-center gap-1.5 font-medium m-0"
                    role="alert"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{emailError}</span>
                  </p>
                )}
              </div>

              {/* Contraseña */}
              <div className="flex flex-col gap-2">
                <label htmlFor="password" className="text-sm font-medium text-text-secondary">
                  Contraseña
                </label>
                <div
                  className={`group flex items-stretch h-12 bg-surface-elevated border rounded-sm overflow-hidden transition-colors ${
                    passwordError
                      ? 'border-status-error focus-within:ring-2 focus-within:ring-status-error/30'
                      : 'border-border-default hover:border-border-focus/60 focus-within:border-border-focus focus-within:ring-2 focus-within:ring-brand-moss/30'
                  }`}
                >
                  <div className="flex items-center justify-center pl-3.5 pr-3">
                    <Lock
                      className={`w-4 h-4 sm:w-5 sm:h-5 transition-colors ${
                        passwordError
                          ? 'text-status-error'
                          : 'text-text-muted group-focus-within:text-brand-moss'
                      }`}
                      aria-hidden="true"
                    />
                  </div>

                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    autoComplete="current-password"
                    required
                    aria-required="true"
                    aria-invalid={!!passwordError}
                    aria-describedby={passwordError ? 'password-error' : undefined}
                    value={password}
                    onChange={handlePasswordChange}
                    onBlur={() => setPasswordError(validatePassword(password))}
                    disabled={isLoading}
                    className={`autofill-oscuro flex-1 w-full h-full bg-transparent border-none outline-none focus:ring-0 text-base sm:text-sm text-text-primary placeholder:text-text-muted ${
                      password && !showPassword ? 'tracking-widest' : ''
                    }`}
                    placeholder="Ingresá tu contraseña"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading || !password}
                    className="flex items-center justify-center px-3.5 bg-transparent text-text-muted hover:text-text-primary transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-moss disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-pressed={showPassword}
                    aria-controls="password"
                    title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {passwordError && (
                  <p
                    id="password-error"
                    className="text-status-error text-xs flex items-center gap-1.5 font-medium m-0"
                    role="alert"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{passwordError}</span>
                  </p>
                )}
              </div>

              {/* Botón principal */}
              <button
                type="submit"
                disabled={isLoading || !!emailError || !!passwordError}
                className="btn btn-primary w-full h-12 mt-1 disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" aria-hidden="true" />
                    <span>Iniciando sesión...</span>
                  </>
                ) : (
                  'Iniciar sesión'
                )}
              </button>
              {admiteHuella && (
                <button type="button" onClick={handleHuella} disabled={isLoading} className="btn btn-outline w-full h-12 disabled:opacity-50">
                  <Fingerprint className="w-5 h-5" aria-hidden="true" />
                  Entrar con desbloqueo del dispositivo
                </button>
              )}
            </form>
          )}

          {/* Volver al sitio */}
          <div className="mt-6 pt-5 border-t border-border-subtle text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-brand-moss transition-colors font-medium py-1.5 px-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-moss group"
            >
              <ArrowLeft
                className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform"
                aria-hidden="true"
              />
              <span>Volver al sitio</span>
            </Link>
          </div>
        </div>

        {/* Pie */}
        <p className="text-center text-text-muted text-xs mt-6 px-4">
          © {new Date().getFullYear()} Folkode. Todos los derechos reservados.
        </p>
      </div>
    </main>
  )
}

function LoginLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas">
      <div className="flex flex-col items-center gap-4">
        <div
          className="w-12 h-12 border-4 border-brand-moss/30 border-t-brand-moss rounded-full animate-spin"
          aria-hidden="true"
        />
        <p className="text-text-secondary font-medium text-sm">Cargando...</p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginLoading />}>
      <LoginForm />
    </Suspense>
  )
}