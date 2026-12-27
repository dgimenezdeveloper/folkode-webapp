import NextAuth from 'next-auth'
import createMiddleware from 'next-intl/middleware'
import type { NextMiddleware } from 'next/server'
import authConfig from '@/lib/auth/auth.config'
import { sinReescribirSesion } from '@/lib/auth/cookieDeSesion'
import { routing } from '@/i18n/routing'

const { auth } = NextAuth(authConfig)
const proteger = auth as unknown as NextMiddleware
const porIdioma = createMiddleware(routing)

export default async function proxy(...args: Parameters<NextMiddleware>) {
  const [request] = args
  const { pathname } = request.nextUrl
  // Solo el panel pide sesión; el resto del sitio solo resuelve el idioma.
  if (pathname !== '/admin' && !pathname.startsWith('/admin/')) return porIdioma(request)

  const respuesta = await proteger(...args)
  return respuesta ? sinReescribirSesion(respuesta) : respuesta
}

export const config = {
  matcher: [
    // Aparte, para que el panel quede protegido también en direcciones con punto.
    '/admin/:path*',
    // Todo lo inglés, también con punto: el 404 necesita saber el idioma.
    '/en/:path*',
    '/((?!api(?:/|$)|_next|_vercel|admin(?:/|$)|.*\\..*).*)',
  ],
}
