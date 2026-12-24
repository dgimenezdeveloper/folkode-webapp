import type { Session } from 'next-auth'

// Sirve con la sesión de `auth()` (servidor) y con la de `useSession()` (navegador).
export function getAccessToken(session: Session | null | undefined): string | undefined {
  return session?.accessToken
}
