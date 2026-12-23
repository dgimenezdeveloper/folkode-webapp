import NextAuth, { CredentialsSignin } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import authConfig from './auth.config'
import { Role } from '@/lib/db/types'

import { API_URL } from '@/services/api'

// El backend bloqueó el login: la pantalla no tiene que decir que la clave está mal.
class DemasiadosIntentos extends CredentialsSignin {
  code = 'demasiados_intentos'
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  session: { strategy: 'jwt' },
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        try {
          // Llamar a la API del backend para autenticar
          const response = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: credentials.email,
              password: credentials.password,
            }),
          })

          if (response.status === 429) throw new DemasiadosIntentos()

          if (!response.ok) {
            return null
          }

          const data = await response.json()
          if (!data.user) return null

          return {
            id: data.user.id,
            email: data.user.email,
            name: data.user.name,
            role: data.user.role,
            image: data.user.image,
            accessToken: data.token,
          }
        } catch (error) {
          if (error instanceof DemasiadosIntentos) throw error
          console.error('Error en autenticación:', error)
          return null
        }
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
        token.id = user.id
        token.accessToken = (user as { accessToken?: string }).accessToken
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as Role
        session.user.id = token.id as string
      }
      // @ts-expect-error NextAuth session type does not include accessToken by default
      session.accessToken = token.accessToken
      return session
    },
  },
})
