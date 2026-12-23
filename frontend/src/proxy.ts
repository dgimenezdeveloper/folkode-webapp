import NextAuth from 'next-auth'
import type { NextMiddleware } from 'next/server'
import authConfig from '@/lib/auth/auth.config'
import { sinReescribirSesion } from '@/lib/auth/cookieDeSesion'

const { auth } = NextAuth(authConfig)
const proteger = auth as unknown as NextMiddleware

export default async function proxy(...args: Parameters<NextMiddleware>) {
  const respuesta = await proteger(...args)
  return respuesta ? sinReescribirSesion(respuesta) : respuesta
}

export const config = {
  matcher: ['/admin/:path*']
}
