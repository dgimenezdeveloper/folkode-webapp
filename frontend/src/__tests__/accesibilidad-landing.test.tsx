/**
 * Accesibilidad de las páginas públicas (#236). jsdom no mide tamaños: se comprueba que cada
 * control use una clase que garantiza los 44 px; la medida real se hace en el navegador.
 */
import { fireEvent, render, screen, cleanup } from '@testing-library/react'
import { usePathname } from 'next/navigation'
import { readFileSync } from 'fs'
import path from 'path'
import Home from '@/app/[locale]/page'
import Nosotros from '@/app/[locale]/nosotros/page'
import Proyectos from '@/app/[locale]/proyectos/page'
import Caso from '@/app/[locale]/proyectos/[slug]/page'
import AvisoNoEncontrado from '@/components/AvisoNoEncontrado'

jest.mock('next/navigation', () => ({ notFound: jest.fn(), usePathname: jest.fn(() => '/') }))

jest.mock('@/services/public.service', () => ({
  publicService: {
    getProjects: jest.fn().mockResolvedValue([
      {
        id: 'p1',
        title: 'Geomuseo',
        slug: 'geomuseo',
        description: 'Museo de geología',
        shortDesc: 'Sitio institucional',
        category: 'WEB',
        status: 'COMPLETED',
        featured: false,
        demoUrl: null,
        liveUrl: 'https://geo-museo.vercel.app/',
        githubUrl: null,
        technologies: ['Next.js'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        images: [],
      },
    ]),
    getTestimonials: jest.fn().mockResolvedValue([
      {
        id: 't1',
        content: 'Muy buen trabajo.',
        rating: 5,
        featured: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        client: { name: 'Ana', company: 'Acme', avatar: null },
      },
      {
        id: 't2',
        content: 'Muy buena atención.',
        rating: 5,
        featured: false,
        createdAt: '2026-01-02T00:00:00.000Z',
        client: { name: 'Juan', company: 'Sur', avatar: null },
      },
    ]),
    getTeam: jest.fn().mockResolvedValue([
      {
        id: 'm1',
        name: 'Darío Giménez',
        role: 'Líder técnico',
        bio: null,
        image: '/Daro.webp',
        order: 1,
        github: 'https://github.com/dgimenezdeveloper',
        linkedin: null,
        twitter: null,
      },
    ]),
  },
}))

const paginas = (locale: 'es' | 'en') =>
  [
    ['inicio', () => Home({ params: Promise.resolve({ locale }) })],
    ['nosotros', () => Nosotros({ params: Promise.resolve({ locale }) })],
    ['proyectos', () => Proyectos({ params: Promise.resolve({ locale }) })],
    ['caso', () => Caso({ params: Promise.resolve({ locale, slug: 'margenx' }) })],
    ['no encontrada', async () => <AvisoNoEncontrado locale={locale} />],
  ] as const

// .btn y .card-clean tienen más de 44 px por su relleno; el enlace al caso siguiente, por sus dos líneas.
const TACTIL = /(^|\s)(btn|card-clean|min-h-11|h-11)(\s|$)/
const esCasoSiguiente = (e: Element) => /Siguiente caso|Next case/.test(e.textContent ?? '')

describe.each([
  ['es', 'Saltar al contenido'],
  ['en', 'Skip to content'],
] as const)('accesibilidad en %s', (locale, saltar) => {
  it.each(paginas(locale))('%s: lo primero que recibe el foco salta al contenido', async (_nombre, pagina) => {
    render(await pagina())

    const primero = document.querySelector('a, button, input, textarea')
    expect(primero).toHaveTextContent(saltar)
    expect(primero).toHaveAttribute('href', '#contenido')
    const principal = screen.getByRole('main')
    expect(principal).toHaveAttribute('id', 'contenido')
    expect(principal).toHaveAttribute('tabindex', '-1')
  })

  it.each(paginas(locale))('%s: los controles miden 44 px como mínimo', async (_nombre, pagina) => {
    render(await pagina())
    const menu = document.querySelector('[aria-controls="menu-movil"]')
    if (menu) fireEvent.click(menu)

    const chicos = [...document.querySelectorAll('a, button, input:not([tabindex="-1"]), textarea')]
      .filter((e) => !TACTIL.test(e.getAttribute('class') ?? '') && !esCasoSiguiente(e))
      .map((e) => e.getAttribute('aria-label') || e.textContent || e.getAttribute('id'))

    expect(chicos).toEqual([])
    cleanup()
  })

  it.each(paginas(locale))('%s: no hay texto de menos de 12 px', async (_nombre, pagina) => {
    const { container } = render(await pagina())

    expect(container.innerHTML).not.toMatch(/text-\[(\d|1[01])px\]|text-\[0\.[0-6]\d*rem\]/)
  })
})

it('el foco de teclado se ve igual en enlaces y botones, sin pisar las utilidades', () => {
  const css = readFileSync(path.resolve(__dirname, '../app/globals.css'), 'utf8')
  const capaBase = css.match(/@layer\s+base\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''

  expect(capaBase).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--color-brand-green\)/)
})

// Una palabra corta («Inicio», «Home») no llega a 44 px de ancho solo con el alto mínimo.
it.each(['es', 'en'] as const)('los enlaces de texto del menú y del pie tienen ancho mínimo en %s', async (locale) => {
  render(await Home({ params: Promise.resolve({ locale }) }))

  const nombre = locale === 'es' ? 'Inicio' : 'Home'
  const enlaces = screen.getAllByRole('link', { name: nombre })
  expect(enlaces.length).toBeGreaterThan(0)
  for (const enlace of enlaces) expect(enlace).toHaveClass('min-w-11')
})

// Sin este margen, al retroceder con Shift+Tab el control enfocado queda detrás del menú fijo (WCAG 2.4.11).
it('el desplazamiento deja libre el alto del menú fijo en las páginas públicas', () => {
  const css = readFileSync(path.resolve(__dirname, '../app/globals.css'), 'utf8')

  expect(css).toMatch(/html:has\(#contenido\)\s*\{[^}]*scroll-padding-top:\s*6\.5rem/)
})

// En celular apaisado el menú no entra en la pantalla y, al ser fijo, la página no lo desplaza.
it('el menú del celular se puede desplazar cuando no entra en la pantalla', async () => {
  render(await Home({ params: Promise.resolve({ locale: 'es' }) }))
  fireEvent.click(document.querySelector('[aria-controls="menu-movil"]')!)

  expect(document.getElementById('menu-movil')).toHaveClass('max-h-[calc(100dvh-6.5rem)]', 'overflow-y-auto')
})

it.each([
  ['es', 'EN'],
  ['en', 'ES'],
] as const)('el nombre del botón de idioma empieza con el texto que se ve en %s', async (locale, sigla) => {
  jest.mocked(usePathname).mockReturnValueOnce(locale === 'en' ? '/en' : '/')
  render(await Home({ params: Promise.resolve({ locale }) }))

  const boton = screen.getByRole('link', { name: new RegExp(`^${sigla}: `) })
  expect(boton).toHaveTextContent(sigla)
})

it.each(['es', 'en'] as const)('el nombre de los enlaces a cada sitio empieza con el texto visible en %s', async (locale) => {
  render(await Proyectos({ params: Promise.resolve({ locale }) }))

  const enlaces = [...document.querySelectorAll('main a[target="_blank"][aria-label]')]
  expect(enlaces.length).toBeGreaterThan(0)
  for (const enlace of enlaces) {
    expect(enlace.getAttribute('aria-label')!.startsWith(enlace.textContent!.trim())).toBe(true)
  }
})