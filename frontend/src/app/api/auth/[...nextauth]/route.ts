import type { NextRequest } from 'next/server'
import { handlers } from '@/lib/auth/auth'
import { sinReescribirSesion } from '@/lib/auth/cookieDeSesion'

export const { POST } = handlers

export async function GET(request: NextRequest) {
  const respuesta = await handlers.GET(request)
  return request.nextUrl.pathname.endsWith('/session') ? sinReescribirSesion(respuesta) : respuesta
}
