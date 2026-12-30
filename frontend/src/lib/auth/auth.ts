import NextAuth, { CredentialsSignin } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import authConfig from './auth.config'
import type { Role } from '@/lib/db/types'

import { API_URL } from '@/services/api'

// El backend bloqueó el login: la pantalla no tiene que decir que la clave está mal.
class DemasiadosIntentos extends CredentialsSignin {
  code = 'demasiados_intentos'
}

// El dispositivo fue dado de baja: el navegador tiene que dejar de pedirlo.
class HuellaDadaDeBaja extends CredentialsSignin {
  code = 'huella_dada_de_baja'
}

interface Ingreso {
  user?: { id: string; email: string; name: string | null; role: Role; image: string | null }
  token: string
}

// Lo que responde el backend, con contraseña o con huella.
function aUsuario({ user, token }: Ingreso) {
  if (!user) return null
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    image: user.image,
    accessToken: token,
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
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

          return aUsuario(await response.json())
        } catch (error) {
          if (error instanceof DemasiadosIntentos) throw error
          console.error('Error en autenticación:', error)
          return null
        }
      },
    }),
    Credentials({
      id: 'passkey',
      name: 'passkey',
      credentials: { respuesta: {} },
      async authorize(credentials) {
        if (typeof credentials?.respuesta !== 'string') return null

        try {
          const response = await fetch(`${API_URL}/api/auth/passkeys/ingresar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ respuesta: JSON.parse(credentials.respuesta) }),
          })

          if (response.status === 429) throw new DemasiadosIntentos()
          if (!response.ok) {
            const error = await response.json().catch(() => null)
            if (error?.code === 'UNKNOWN_PASSKEY') throw new HuellaDadaDeBaja()
            return null
          }

          return aUsuario(await response.json())
        } catch (error) {
          if (error instanceof CredentialsSignin) throw error
          console.error('Error en el ingreso con huella:', error)
          return null
        }
      },
    }),
  ],
})
