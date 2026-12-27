import { render, screen } from '@testing-library/react'
import Home from '@/app/[locale]/page'
import NosotrosPage from '@/app/[locale]/nosotros/page'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'

jest.mock('@/services/contact.service', () => ({ contactService: { sendMessage: jest.fn() } }))

const es = { params: Promise.resolve({ locale: 'es' }) }
const titulo = (name: string) => screen.queryByRole('heading', { name })

describe('inicio y /nosotros (#238)', () => {
  it('el inicio no muestra equipo ni historia', async () => {
    render(await Home(es))
    expect(titulo('Quiénes hacemos Folkode')).not.toBeInTheDocument()
    expect(titulo('Nuestra Historia')).not.toBeInTheDocument()
  })

  it('/nosotros muestra el equipo', async () => {
    render(await NosotrosPage(es))
    expect(titulo('Quiénes hacemos Folkode')).toBeInTheDocument()
  })

  // #003d5b sobre el fondo oscuro no llega al contraste AA.
  it('/nosotros no escribe texto en azul petrolito', async () => {
    const { container } = render(await NosotrosPage(es))
    expect(container.querySelector('[class*="text-[var(--color-brand-blue)]"]')).toBeNull()
  })

  it('el menú y el pie no apuntan a secciones quitadas', () => {
    const { container } = render(<><Navbar /><Footer /></>)
    const destinos = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(destinos).not.toEqual(expect.arrayContaining(['/#equipo']))
    expect(destinos).not.toContain('/#nosotros')
  })

  // En 820 px los enlaces no entran junto al logo y al botón.
  it('el menú se pliega por debajo de 1024 px', () => {
    render(<Navbar />)
    const boton = screen.getByRole('button', { name: 'Abrir menú' })
    expect(boton).toHaveClass('lg:hidden')
    expect(boton).not.toHaveClass('md:hidden')
  })
})
