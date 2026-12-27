import { render, screen } from '@testing-library/react'
import Contact from '@/components/sections/Contact'
import Footer from '@/components/layout/Footer'
import { organizationJsonLd } from '@/lib/seo'

jest.mock('@/services/contact.service', () => ({
  contactService: { sendMessage: jest.fn() },
}))

const CORREO = 'contacto@folkode.com.ar'

describe('correo que publica el sitio (#314)', () => {
  it.each([
    ['la sección de contacto', <Contact key="contacto" />],
    ['el pie de página', <Footer key="pie" />],
  ])('%s enlaza a la casilla del dominio', (_lugar, componente) => {
    render(componente)
    expect(screen.getByRole('link', { name: new RegExp(CORREO) })).toHaveAttribute('href', `mailto:${CORREO}`)
  })

  it('los datos estructurados publican la misma casilla', () => {
    expect(organizationJsonLd().email).toBe(CORREO)
  })
})
