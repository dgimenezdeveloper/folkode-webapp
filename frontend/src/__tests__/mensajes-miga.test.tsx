import { render, screen } from '@testing-library/react'
import AdminLayout from '@/app/admin/layout'

jest.mock('next/navigation', () => ({
  usePathname: () => '/admin/mensajes/cmf0abc123',
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}))
jest.mock('next-auth/react', () => ({
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
  useSession: () => ({ data: { user: { name: 'Admin' } }, status: 'authenticated' }),
  signOut: jest.fn(),
}))

it('la miga de pan de un mensaje no muestra su identificador (#227)', () => {
  render(<AdminLayout>contenido</AdminLayout>)

  expect(screen.getByText('Detalle')).toBeTruthy()
  expect(screen.queryByText('cmf0abc123')).toBeNull()
})
