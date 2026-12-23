import type { NextAuthConfig } from 'next-auth'
import type { Role } from '@/lib/db/types'
import { DURACION_SESION, tokenVencido } from './vencimiento'

// This configuration is used in the middleware (Edge Runtime)
// It does NOT include the Prisma adapter since Prisma doesn't work in Edge
export default {
  pages: {
    signIn: '/admin/login',
    error: '/admin/login',
  },
  session: { strategy: 'jwt', maxAge: DURACION_SESION },
  providers: [], // Providers are added in auth.ts with full config
  callbacks: {
    // Estos dos callbacks los usan también el proxy y auth.ts.
    jwt({ token, user }) {
      if (user) {
        token.role = user.role
        token.id = user.id
        token.accessToken = user.accessToken
      }
      // La cookie se renueva en cada lectura y el token del backend no: al vencer, se cierra la sesión.
      return tokenVencido(token.accessToken) ? null : token
    },
    session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as Role
        session.user.id = token.id as string
      }
      return Object.assign(session, { accessToken: token.accessToken as string | undefined })
    },
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const isAdminRoute = nextUrl.pathname.startsWith('/admin')
      const isLoginPage = nextUrl.pathname === '/admin/login'

      if (isAdminRoute && !isLoginPage) {
        if (isLoggedIn) {
          // Check for VIEWER role restriction
          const user = auth?.user
          if (user?.role === 'VIEWER') {
            return Response.redirect(new URL('/', nextUrl))
          }
          return true
        }
        return false // Redirect to login
      } else if (isLoginPage && isLoggedIn && nextUrl.searchParams.get('error') !== 'SesionVencida') {
        // Con sesión vencida no se redirige: un pedido en curso puede haber repuesto la cookie.
        // Redirect logged in users away from login page
        return Response.redirect(new URL('/admin', nextUrl))
      }
      return true
    },
  },
} satisfies NextAuthConfig
