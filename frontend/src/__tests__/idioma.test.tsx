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

  // Hay proyectos propios: no todo es «para clientes» ni un «caso de éxito».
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

// Sin archivo propio, un 404 del panel usaría el público, con su menú fijo sobre el del admin.
describe('404 del panel (#238)', () => {
  it('está en español, vuelve al panel y no trae el menú público', () => {
    render(<NoEncontradaEnElPanel />)
    expect(screen.getByRole('heading', { name: 'No encontramos este registro' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al panel' })).toHaveAttribute('href', '/admin')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })
})

describe('textos de /nosotros (#238)', () => {
  // Nadie del equipo figura hoy como diseñador ni arquitecto.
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
