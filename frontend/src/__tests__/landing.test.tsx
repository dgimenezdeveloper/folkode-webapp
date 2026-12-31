import { render, screen } from '@testing-library/react'
import Home from '@/app/[locale]/page'
import NosotrosPage from '@/app/[locale]/nosotros/page'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'

jest.mock('@/services/contact.service', () => ({ contactService: { sendMessage: jest.fn() } }))

jest.mock('@/services/public.service', () => ({
  publicService: {
    getTeam: jest.fn().mockResolvedValue([
      {
        id: '1',
        name: 'Darío Giménez',
        role: 'Líder técnico',
        bio: null,
        image: '/Daro.webp',
        order: 1,
        github: null,
        linkedin: null,
        twitter: null,
      },
    ]),
    getTestimonials: jest.fn().mockResolvedValue([]),
    getProjects: jest.fn().mockResolvedValue([]),
  },
}))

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

  it.each([
    ['el menú', Navbar],
    ['el pie', Footer],
  ])('%s sigue el orden del inicio y llama «Nosotros» a /nosotros', (_, Componente) => {
    const { container } = render(<Componente />)
    const destinos = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? '')
    const proyectos = destinos.findIndex((d) => d.endsWith('proyectos'))
    expect(proyectos).toBeGreaterThan(-1)
    expect(proyectos).toBeLessThan(destinos.indexOf('/#servicios'))
    expect(screen.getByRole('link', { name: 'Nosotros' })).toHaveAttribute('href', '/nosotros')
  })

  // En 820 px los enlaces no entran junto al logo y al botón.
  it('el menú se pliega por debajo de 1024 px', () => {
    render(<Navbar />)
    const boton = screen.getByRole('button', { name: 'Abrir menú' })
    expect(boton).toHaveClass('lg:hidden')
    expect(boton).not.toHaveClass('md:hidden')
  })
})