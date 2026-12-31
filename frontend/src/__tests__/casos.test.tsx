import fs from 'fs'
import path from 'path'
import { render, screen } from '@testing-library/react'
import Home from '@/app/[locale]/page'
import { casos } from '@/content/casos'
import PaginaDeCaso, { generateStaticParams, generateMetadata, dynamicParams } from '@/app/[locale]/proyectos/[slug]/page'
import ProyectosPage from '@/app/[locale]/proyectos/page'
import sitemap from '@/app/sitemap'
import { SITE_URL } from '@/lib/seo'
import { notFound } from 'next/navigation'

jest.mock('@/services/contact.service', () => ({ contactService: { sendMessage: jest.fn() } }))

jest.mock('@/services/public.service', () => ({
  publicService: {
    getProjects: jest.fn().mockResolvedValue([
      { id: '1', title: 'Geomuseo', shortDesc: 'Página institucional para museo de geología', technologies: ['Next.js', 'Tailwind CSS', 'TypeScript'], liveUrl: 'https://geo-museo.vercel.app/' },
      { id: '2', title: 'Luminova', shortDesc: 'Software ERP de ensamblado de luminarias y control de inventario', technologies: ['React', 'Python', 'Django', 'PostgreSQL'], liveUrl: 'https://luminovaerp.pythonanywhere.com/' },
      { id: '3', title: 'RadioGo', shortDesc: 'Plataforma de streaming de radio y entretenimiento', technologies: ['React', 'Node.js', 'Socket.io'], liveUrl: 'https://radiogo.com.ar/' },
      { id: '4', title: 'Andet', shortDesc: 'E-commerce de productos industriales de servicios eléctricos', technologies: ['React', 'Django', 'PostgreSQL'], liveUrl: 'https://demo-andet-ecommerce.onrender.com/' },
      { id: '5', title: 'Mi Cocina Sin TACC', shortDesc: 'Landing page para recetas y productos sin gluten', technologies: ['React', 'Node.js'], liveUrl: 'https://micocinasintacc.vercel.app/' },
      { id: '6', title: 'Moonlight Eventos', shortDesc: 'Landing page para organización de eventos sociales y corporativos', technologies: ['Next.js', 'Tailwind CSS'], liveUrl: 'https://moonlight-eventos.vercel.app/' },
    ]),
    getTestimonials: jest.fn().mockResolvedValue([]),
    getTeam: jest.fn().mockResolvedValue([]),
  },
}))

jest.mock('next/navigation', () => ({
  usePathname: () => '/',
  notFound: jest.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
}))

const abrir = async (slug: string) => render(await PaginaDeCaso({ params: Promise.resolve({ locale: 'es', slug }) }))

const es = { params: Promise.resolve({ locale: 'es' }) }
const PUBLIC = path.join(__dirname, '../../public')

describe('contenido de los casos (#238)', () => {
  it('hay cuatro casos con slug único', () => {
    expect(casos.map((c) => c.slug)).toEqual(['el-arca-gym', 'plataforma-logistica', 'margenx', 'gymflow'])
  })

  it('solo la plataforma de logística es confidencial y no tiene capturas ni enlace', () => {
    const confidenciales = casos.filter((c) => c.confidencial)
    expect(confidenciales.map((c) => c.slug)).toEqual(['plataforma-logistica'])
    expect(confidenciales[0].capturas).toEqual([])
    expect(confidenciales[0].enlace).toBeUndefined()
  })

  it('cada captura existe en public/ y pesa hasta 300 KB', () => {
    for (const { src } of casos.flatMap((c) => c.capturas)) {
      const { size } = fs.statSync(path.join(PUBLIC, src))
      expect(size).toBeGreaterThan(0)
      expect(size).toBeLessThanOrEqual(300 * 1024)
    }
  })

  it('el inicio enlaza cada caso desde la sección #proyectos', async () => {
    const { container } = render(await Home(es))
    const seccion = container.querySelector('#proyectos')!
    expect(screen.getByRole('heading', { name: 'Casos de estudio' })).toBeInTheDocument()
    const destinos = [...seccion.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    for (const { slug } of casos) expect(destinos).toContain(`/proyectos/${slug}`)
  })
})

describe('tarjetas de casos (#238)', () => {
  it('no usan card-clean, para que la portada llegue al borde', async () => {
    const { container } = render(await ProyectosPage(es))
    for (const tarjeta of container.querySelectorAll('article')) expect(tarjeta).not.toHaveClass('card-clean')
  })

  it('cada caso usa una portada distinta', () => {
    const portadas = casos.flatMap((c) => (c.capturas[0] ? [c.capturas[0].src] : []))
    expect(new Set(portadas).size).toBe(portadas.length)
  })

  it('GymFlow muestra su propio inicio de sesión', async () => {
    render(await ProyectosPage(es))
    const tarjeta = screen.getByRole('heading', { name: 'GymFlow' }).closest('article')!
    expect(tarjeta.querySelector('img')).toHaveAttribute('alt', 'Pantalla de inicio de sesión de GymFlow')
    expect(tarjeta).not.toHaveTextContent('Punto de partida')
  })
})

describe('páginas de casos (#238)', () => {
  it('genera solo los cuatro slugs', async () => {
    expect(generateStaticParams()).toEqual(casos.map(({ slug }) => ({ slug })))
    expect(dynamicParams).toBe(false)
  })

  it.each(['no-existe', 'MargenX'])('el slug %s llama a notFound', async (slug) => {
    await expect(abrir(slug)).rejects.toThrow('NEXT_NOT_FOUND')
    expect(notFound).toHaveBeenCalled()
  })

  it('el epígrafe de una captura no se lee además del alt', async () => {
    const { container } = await abrir('el-arca-gym')
    expect(container.querySelector('main figcaption')).toHaveAttribute('aria-hidden', 'true')
  })

  it('cada caso declara su título, descripción, canónica y Open Graph', async () => {
    for (const { slug, nombre, problema } of casos) {
      const metadata = await generateMetadata({ params: Promise.resolve({ locale: 'es', slug }) })
      expect(metadata).toMatchObject({
        title: nombre,
        description: problema,
        alternates: { canonical: `/proyectos/${slug}` },
        openGraph: { title: `${nombre} | Folkode`, description: problema, url: `/proyectos/${slug}` },
      })
    }
  })

  it('un slug inexistente no declara metadata', async () => {
    await expect(generateMetadata({ params: Promise.resolve({ locale: 'es', slug: 'no-existe' }) })).resolves.toEqual({})
  })

  it('muestra estado, rol, período, stack y qué hicimos', async () => {
    await abrir('el-arca-gym')
    for (const texto of ['En producción', 'Desarrollo full-stack y conducción técnica', '2025 – hoy']) {
      expect(screen.getByText(texto)).toBeInTheDocument()
    }
    expect(screen.getByText(/Socket\.io/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Qué hicimos' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Qué sigue' })).toBeInTheDocument()
  })

  it('sin qué sigue ni enlace no deja títulos vacíos', async () => {
    await abrir('gymflow')
    expect(screen.queryByRole('heading', { name: 'Qué sigue' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /ver sitio/i })).not.toBeInTheDocument()
  })

  it('el caso confidencial muestra el esquema y el aviso, sin imágenes del proyecto', async () => {
    const { container } = await abrir('plataforma-logistica')
    expect(screen.getByRole('list', { name: 'Esquema general de la solución' })).toBeInTheDocument()
    expect(screen.getByText(/bajo acuerdo de confidencialidad/i)).toBeInTheDocument()
    expect(container.querySelector('main img')).toBeNull()
    expect(container.querySelector('main figcaption')).toHaveTextContent(/^Esquema general:/)
  })

  it('el esquema une sus piezas con conectores decorativos', async () => {
    await abrir('plataforma-logistica')
    const esquema = screen.getByRole('list', { name: 'Esquema general de la solución' })
    const conectores = esquema.querySelectorAll('svg[aria-hidden="true"]')
    expect(conectores).toHaveLength(esquema.querySelectorAll('li').length - 1)
  })

  it('/proyectos separa los casos de los demás proyectos', async () => {
    render(await ProyectosPage(es))
    expect(screen.getByRole('heading', { name: 'Casos de estudio' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Más proyectos' })).toBeInTheDocument()
    for (const nombre of ['Geomuseo', 'Luminova', 'RadioGo', 'Andet', 'Mi Cocina Sin TACC', 'Moonlight Eventos']) {
      expect(screen.getByRole('heading', { name: nombre })).toBeInTheDocument()
    }
  })

  it('el sitemap incluye cada caso', () => {
    const urls = sitemap().map((e) => e.url)
    for (const { slug } of casos) expect(urls).toContain(`${SITE_URL}/proyectos/${slug}`)
  })
})