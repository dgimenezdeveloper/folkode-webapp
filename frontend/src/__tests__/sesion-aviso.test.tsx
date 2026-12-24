import { render, screen, waitFor } from '@testing-library/react'
import { signOut } from 'next-auth/react'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'

// Va en un archivo aparte: el cierre se dispara una sola vez por carga de la página.
jest.mock('next-auth/react', () => ({ signOut: jest.fn() }))

it('el aviso de carga con 401 cierra la sesión (#219)', async () => {
  render(<AvisoDeCarga que="los clientes" status={401} />)

  expect(screen.getByRole('alert')).toHaveTextContent('Tu sesión venció')
  await waitFor(() => expect(signOut).toHaveBeenCalledWith({ callbackUrl: '/admin/login?error=SesionVencida' }))
})
