import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import Home, { dynamicParams as soloIdiomas, generateMetadata as metaInicio } from '@/app/[locale]/page'
import Nosotros from '@/app/[locale]/nosotros/page'
import Proyectos from '@/app/[locale]/proyectos/page'
import Caso from '@/app/[locale]/proyectos/[slug]/page'
import Navbar from '@/components/layout/Navbar'
import Contact from '@/components/sections/Contact'
import AvisoNoEncontrado from '@/components/AvisoNoEncontrado'
import ErrorDePagina from '@/app/[locale]/error'
import ErrorDelPanel from '@/app/admin/error'
import { casos, casosEn } from '@/content/casos'
import { textos } from '@/content/textos'
import { otroIdioma, rutaDe } from '@/i18n/rutas'
import sitemap from '@/app/sitemap'
import { SITE_URL } from '@/lib/seo'
import { contactService } from '@/services/contact.service'
import { ApiError } from '@/services/api'
import { usePathname } from 'next/navigation'

jest.mock('@/services/contact.service', () => ({ contactService: { sendMessage: jest.fn() } }))
jest.mock('next/navigation', () => ({ notFound: jest.fn(), usePathname: jest.fn(() => '/') }))

const en = Promise.resolve({ locale: 'en' })
// Palabras y signos que solo aparecen si quedó texto sin traducir.
const ESPANOL = /[¿¡ñ]|ción\b|\b(Inicio|Servicios|Proyectos|Contacto|Historia|Nosotros|Volver|Nuestro|Nuestra|Qué|Cómo|para|con|los|las)\b/

const textoCompleto = () =>
  [
    document.body.textContent,
    ...[...document.querySelectorAll('[alt],[aria-label],[placeholder],[title]')].flatMap((e) =>
      ['alt', 'aria-label', 'placeholder', 'title'].map((a) => e.getAttribute(a))
    ),
  ]
    .join(' ')
    // Nombres propios que llevan tilde o ñ.
    .replace(/Ver en español|Darío Giménez|Laura Giménez|Federico Paál|Mi Cocina Sin TACC|Guarda del Cacique|Español/g, '')

describe('rutas por idioma (#341)', () => {
  it.each([
    ['/', '/', '/en'],
    ['/nosotros', '/nosotros', '/en/about'],
    ['/proyectos', '/proyectos', '/en/projects'],
    ['/proyectos/margenx', '/proyectos/margenx', '/en/projects/margenx'],
    ['/#contacto', '/#contacto', '/en#contacto'],
  ])('%s', (ruta, es, ingles) => {
    expect(rutaDe('es', ruta)).toBe(es)
    expect(rutaDe('en', ruta)).toBe(ingles)
  })

  it.each([
    ['/', 'en', '/en'],
    ['/es', 'en', '/en'],
    ['/en', 'es', '/'],
    ['/nosotros', 'en', '/en/about'],
    ['/es/proyectos/margenx', 'en', '/en/projects/margenx'],
    ['/en/projects/margenx', 'es', '/proyectos/margenx'],
    ['/en/about', 'es', '/nosotros'],
    ['/no-existe', 'en', '/en'],
    // Precargar el equivalente de un caso inexistente dejaba a Next en un bucle de redirecciones.
    ['/proyectos/no-existe', 'en', '/en'],
  ])('desde %s el botón lleva a %s en %s', (desde, locale, href) => {
    expect(otroIdioma(desde)).toEqual({ locale, href })
  })

  // Sin esto, /foo.txt entraba como si «foo.txt» fuera un idioma y salía el 404 de Next en inglés.
  it('el inicio solo existe para los idiomas del sitio', () => {
    expect(soloIdiomas).toBe(false)
  })

  it('el botón del menú apunta a la misma página en el otro idioma', () => {
    jest.mocked(usePathname).mockReturnValue('/en/projects/margenx')
    render(<Navbar locale="en" />)
    const boton = screen.getByRole('link', { name: 'ES: Ver en español' })
    expect(boton).toHaveAttribute('href', '/proyectos/margenx')
    expect(boton).toHaveAttribute('hreflang', 'es')
  })
})

describe('páginas en inglés (#341)', () => {
  it.each([
    ['inicio', () => Home({ params: en })],
    ['nosotros', () => Nosotros({ params: en })],
    ['proyectos', () => Proyectos({ params: en })],
    ...casos.map(({ slug }) => [slug, () => Caso({ params: Promise.resolve({ locale: 'en', slug }) })] as const),
  ] as const)('%s no deja texto en español', async (_nombre, pagina) => {
    render(await pagina())
    expect(textoCompleto()).not.toMatch(ESPANOL)
  })

  it('la página no encontrada sale en el idioma de la dirección', () => {
    jest.mocked(usePathname).mockReturnValue('/en/nope')
    render(<AvisoNoEncontrado />)
    expect(screen.getByRole('heading', { name: 'We could not find this page' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/en')
  })

  it('los dos idiomas tienen los mismos casos, con sus imágenes', () => {
    expect(casosEn('en').map((c) => c.slug)).toEqual(casos.map((c) => c.slug))
    expect(casosEn('en').map((c) => c.capturas.map((x) => x.src))).toEqual(casos.map((c) => c.capturas.map((x) => x.src)))
  })

  it('los dos idiomas definen los mismos textos', () => {
    const forma = (v: unknown): unknown =>
      v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, forma(x)])) : typeof v
    expect(forma(textos('en'))).toEqual(forma(textos('es')))
  })
})

describe('aviso de error (#341)', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}))
  afterEach(() => jest.mocked(console.error).mockRestore())

  it('sale en inglés bajo /en y permite reintentar', () => {
    jest.mocked(usePathname).mockReturnValue('/en/projects')
    const reset = jest.fn()
    render(<ErrorDePagina error={new Error('boom')} reset={reset} />)
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(reset).toHaveBeenCalled()
  })

  // El panel ya tiene su <main>; uno adentro de otro confunde al lector de pantalla.
  it('en el panel no agrega otro <main>', () => {
    jest.mocked(usePathname).mockReturnValue('/admin/clientes')
    render(<ErrorDelPanel error={new Error('boom')} reset={jest.fn()} />)
    expect(screen.getByRole('heading', { name: 'Algo salió mal' })).toBeInTheDocument()
    expect(screen.queryByRole('main')).not.toBeInTheDocument()
  })
})

describe('menú en inglés (#341)', () => {
  it('sigue el orden del inicio y llama «About us» a /about', () => {
    jest.mocked(usePathname).mockReturnValue('/en')
    render(<Navbar locale="en" />)
    const destinos = screen.getAllByRole('link').map((a) => a.getAttribute('href'))
    expect(destinos.indexOf('/en#proyectos')).toBeLessThan(destinos.indexOf('/en#servicios'))
    expect(screen.getByRole('link', { name: 'About us' })).toHaveAttribute('href', '/en/about')
  })
})

describe('formulario en inglés (#341)', () => {
  const completar = () => {
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Ana' } })
    fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: 'ana@example.com' } })
    fireEvent.change(screen.getByLabelText(/message/i), { target: { value: 'I need a web application.' } })
    fireEvent.click(screen.getByRole('button', { name: /send/i }))
  }

  it('valida en inglés', async () => {
    render(<Contact locale="en" />)
    fireEvent.click(screen.getByRole('button', { name: /send/i }))
    expect(await screen.findByText('Name must be at least 2 characters')).toBeInTheDocument()
  })

  it.each([
    [429, 'Too many messages in a short time. Please try again later.'],
    [400, 'Something went wrong while sending your message.'],
  ])('no muestra el mensaje en español de la API (%s)', async (status, esperado) => {
    jest.mocked(contactService.sendMessage).mockRejectedValueOnce(
      new ApiError('Datos inválidos', status, 'X', [{ field: 'email', message: 'Correo inválido' }])
    )
    render(<Contact locale="en" />)
    completar()
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(esperado))
    expect(document.body).not.toHaveTextContent(/inválido/)
  })
})

describe('SEO por idioma (#341)', () => {
  it('cada idioma tiene su canonical y apunta al otro', async () => {
    const meta = await metaInicio({ params: en })
    expect(meta.alternates).toEqual({ canonical: '/en', languages: { 'es-AR': '/', en: '/en', 'x-default': '/' } })
    expect((meta.openGraph as { locale: string }).locale).toBe('en_US')
  })

  it('el sitemap incluye las dos versiones', () => {
    const urls = sitemap().map((e) => e.url)
    expect(urls).toEqual(expect.arrayContaining([`${SITE_URL}/en`, `${SITE_URL}/en/about`, `${SITE_URL}/en/projects/gymflow`]))
  })
})
