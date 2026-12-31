import { fireEvent, render, screen } from '@testing-library/react'
import Home from '@/app/[locale]/page'
import ProyectosPage from '@/app/[locale]/proyectos/page'
import { metadataDe } from '@/lib/seo'
import NoEncontrada from '@/app/[locale]/not-found'
import NoEncontradaEnElPanel from '@/app/admin/not-found'
import ErrorDePagina from '@/app/[locale]/error'
import NosotrosPage from '@/app/[locale]/nosotros/page'
import PaginaDeCaso from '@/app/[locale]/proyectos/[slug]/page'
import Navbar from '@/components/layout/Navbar'

jest.mock('@/services/contact.service', () => ({ contactService: { sendMessage: jest.fn() } }))

jest.mock('@/services/public.service', () => ({
  publicService: {
    getTeam: jest.fn().mockResolvedValue([
      { id: '1', name: 'Darío Giménez', role: 'Líder técnico, Scrum Master, desarrollo full stack, n8n y automatización', image: '/Daro.webp', github: 'https://github.com/dgimenezdeveloper', linkedin: 'https://www.linkedin.com/in/daseg/' },
      { id: '2', name: 'Federico Paál', role: 'Líder de frontend', image: '/fede.webp', github: 'https://github.com/FedericoPaal', linkedin: 'https://linkedin.com/in/federico-paal' },
      { id: '3', name: 'Mauri Barreras', role: 'Líder de backend', image: '/mauri.webp', github: 'https://github.com/MauricioBarreras', linkedin: 'https://www.linkedin.com/in/mauricio-barreras-235b8128a/' },
      { id: '4', name: 'Agus Ovejero', role: 'Testing, automatización de QA y calidad de código', image: '/Ovejero.webp', github: 'https://github.com/agustin-ovejero', linkedin: 'https://linkedin.com/in/agustin-ovejero' },
      { id: '5', name: 'Celina Pereyra', role: 'Desarrollo frontend, community manager y redes sociales', image: '/celi.webp', github: 'https://github.com/CelinaJP', linkedin: 'https://www.linkedin.com/in/celina-pereyra-2b4b6219b/' },
      { id: '6', name: 'Facundo Dallera', role: 'Desarrollo backend y frontend', image: '/dashi.webp', github: 'https://github.com/facudalle-dev' },
      { id: '7', name: 'Sasha Porchia', role: 'Desarrollo frontend', image: '/sasha.webp', github: 'https://github.com/SashaPorchia' },
      { id: '8', name: 'Laura Giménez', role: 'Desarrollo backend', image: '/laura-gimenez.webp', github: 'https://github.com/Laura-gim' },
      { id: '9', name: 'Gabriel Sosa', role: 'Desarrollo backend', image: '/gabrielsosa.webp', github: 'https://github.com/OGabrielSosa' },
    ]),
    getProjects: jest.fn().mockResolvedValue([]),
    getTestimonials: jest.fn().mockResolvedValue([]),
  },
}))

const es = { params: Promise.resolve({ locale: 'es' }) }

describe('textos en español (#238)', () => {
  it('la página no encontrada está en español y vuelve al inicio', () => {
    render(<NoEncontrada />)
    expect(screen.getByRole('heading', { name: 'No encontramos esta página' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
  })

  it('el error inesperado está en español y permite reintentar', () => {
    const reset = jest.fn()
    render(<ErrorDePagina error={new Error('boom')} reset={reset} />)
    expect(screen.getByRole('heading', { name: 'Algo salió mal' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(reset).toHaveBeenCalled()
  })

  it('los textos hablan de casos de estudio, también los propios', async () => {
    render(<>{await Home(es)}{await ProyectosPage(es)}</>)
    expect(document.body).not.toHaveTextContent(/casos de éxito|para nuestros clientes/i)
    expect(JSON.stringify(metadataDe('es', 'proyectos'))).not.toMatch(/casos de éxito|para nuestros clientes/i)
    expect(screen.getByRole('link', { name: 'Ver casos de estudio' })).toBeInTheDocument()
  })
})

describe('menú plegado (#238)', () => {
  it('anuncia si está abierto y qué controla', () => {
    render(<Navbar />)
    const boton = screen.getByRole('button', { name: 'Abrir menú' })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'true')
    expect(document.getElementById(boton.getAttribute('aria-controls')!)).toBeInTheDocument()
  })
})

describe('rótulos en español (#238)', () => {
  it('los roles del equipo están en español', async () => {
    render(await NosotrosPage(es))
    expect(document.body).not.toHaveTextContent(/Developer|Designer|Quality Assurance|Lead /)
  })

  it('la ficha del caso y el logo no usan rótulos en inglés', async () => {
    const { container } = render(await PaginaDeCaso({ params: Promise.resolve({ locale: 'es', slug: 'el-arca-gym' }) }))
    expect(screen.getByText('Tecnologías')).toBeInTheDocument()
    expect(screen.queryByText('Stack')).not.toBeInTheDocument()
    expect(container.querySelector('img[alt="Folkode Logo"]')).toBeNull()
  })
})

describe('404 del panel (#238)', () => {
  it('está en español, vuelve al panel y no trae el menú público', () => {
    render(<NoEncontradaEnElPanel />)
    expect(screen.getByRole('heading', { name: 'No encontramos este registro' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al panel' })).toHaveAttribute('href', '/admin')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })
})

describe('textos de /nosotros (#238)', () => {
  it('el subtítulo del equipo no promete roles que no hay', async () => {
    render(await NosotrosPage(es))
    expect(document.body).not.toHaveTextContent(/diseñadores|arquitectos/i)
  })

  it('la descripción no repite «equipo»', () => {
    expect(String(metadataDe('es', 'nosotros').description).match(/equipo/gi)).toHaveLength(1)
  })
})

describe('roles del equipo (#238)', () => {
  it.each([
    ['Darío Giménez', 'Líder técnico, Scrum Master, desarrollo full stack, n8n y automatización'],
    ['Federico Paál', 'Líder de frontend'],
    ['Mauri Barreras', 'Líder de backend'],
    ['Agus Ovejero', 'Testing, automatización de QA y calidad de código'],
    ['Celina Pereyra', 'Desarrollo frontend, community manager y redes sociales'],
    ['Facundo Dallera', 'Desarrollo backend y frontend'],
    ['Sasha Porchia', 'Desarrollo frontend'],
    ['Laura Giménez', 'Desarrollo backend'],
    ['Gabriel Sosa', 'Desarrollo backend'],
  ])('%s figura con su rol', async (nombre, rol) => {
    render(await NosotrosPage(es))
    const tarjeta = screen.getByRole('heading', { name: nombre }).parentElement!
    expect(tarjeta).toHaveTextContent(rol)
  })
})