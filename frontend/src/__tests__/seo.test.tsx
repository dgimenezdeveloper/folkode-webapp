import { readFileSync } from 'fs'
import { join } from 'path'
import { render } from '@testing-library/react'
import sitemap from '@/app/sitemap'
import robots from '@/app/robots'
import { SITE_URL, normalizarUrl, organizationJsonLd, webSiteJsonLd } from '@/lib/seo'
import nextConfig from '../../next.config'
import { metadata as raiz } from '@/app/layout'
import { metadata as nosotros } from '@/app/nosotros/page'
import { metadata as proyectos } from '@/app/proyectos/page'
import { metadata as inicio } from '@/app/page'
import JsonLd from '@/components/seo/JsonLd'

// El layout carga fuentes con next/font/local, que solo existe dentro del build de Next.
jest.mock('../app/globals.css', () => ({}))
jest.mock('next/font/local', () => () => ({ variable: 'fuente', className: 'fuente' }))

describe('URL del sitio', () => {
  it('es absoluta, https y sin barra final', () => {
    expect(SITE_URL).toMatch(/^https:\/\/[^/]+$/)
  })

  it('metadataBase del layout usa la misma URL', () => {
    expect(String(raiz.metadataBase)).toBe(`${SITE_URL}/`)
  })
})

describe('normalizarUrl', () => {
  const defecto = 'https://www.folkode.com.ar'

  it('acepta un origen https y quita la barra final', () => {
    expect(normalizarUrl('https://preview.folkode.com.ar/')).toBe('https://preview.folkode.com.ar')
  })

  it.each([
    ['vacía', undefined],
    ['http', 'http://folkode.com.ar'],
    ['con espacios', 'https://folkode .com.ar'],
    ['con ruta', 'https://folkode.com.ar/inicio'],
    ['con query', 'https://folkode.com.ar?a=1'],
    ['con hash', 'https://folkode.com.ar/#x'],
    ['con credenciales', 'https://usuario:clave@folkode.com.ar'],
    ['con caracteres inválidos', 'https://folkode<>.com.ar'],
  ])('usa la URL por defecto si es %s', (_nombre, valor) => {
    expect(normalizarUrl(valor)).toBe(defecto)
  })
})

describe('sitemap', () => {
  const entradas = sitemap()
  const urls = entradas.map((e) => e.url)

  it('lista las páginas públicas con URL absoluta', () => {
    expect(urls).toEqual(
      expect.arrayContaining([`${SITE_URL}/`, `${SITE_URL}/nosotros`, `${SITE_URL}/proyectos`])
    )
  })

  it('no incluye el admin ni el login', () => {
    expect(urls.some((u) => u.includes('/admin'))).toBe(false)
  })

  it('no repite URLs', () => {
    expect(new Set(urls).size).toBe(urls.length)
  })
})

describe('robots', () => {
  const r = robots()
  const regla = Array.isArray(r.rules) ? r.rules[0] : r.rules

  it('permite el sitio y bloquea /admin', () => {
    expect(regla.allow).toBe('/')
    expect(regla.disallow).toContain('/admin')
  })

  it('apunta al sitemap con URL absoluta', () => {
    expect(r.sitemap).toBe(`${SITE_URL}/sitemap.xml`)
  })
})

describe('datos estructurados', () => {
  it('Organization lleva nombre, url, logo absoluto y perfiles', () => {
    const org = organizationJsonLd()
    expect(org['@context']).toBe('https://schema.org')
    expect(org['@type']).toBe('Organization')
    expect(org.name).toBe('Folkode')
    expect(org.url).toBe(SITE_URL)
    expect(org.logo).toMatch(/^https:\/\//)
    expect(org.sameAs.length).toBeGreaterThan(0)
    org.sameAs.forEach((u: string) => expect(u).toMatch(/^https:\/\//))
  })

  it('WebSite lleva nombre, url e idioma', () => {
    const web = webSiteJsonLd()
    expect(web['@type']).toBe('WebSite')
    expect(web.url).toBe(SITE_URL)
    expect(web.inLanguage).toBe('es-AR')
  })

  it('JsonLd emite un script application/ld+json que se puede parsear', () => {
    const { container } = render(<JsonLd data={organizationJsonLd()} />)
    const script = container.querySelector('script[type="application/ld+json"]')
    expect(script).not.toBeNull()
    expect(JSON.parse(script!.textContent ?? '').name).toBe('Folkode')
  })

  it('JsonLd escapa "<" para que un texto no cierre el script', () => {
    const { container } = render(<JsonLd data={{ name: '</script><b>' }} />)
    const script = container.querySelector('script')!
    expect(script.textContent).not.toContain('</script>')
    expect(JSON.parse(script.textContent ?? '').name).toBe('</script><b>')
  })
})

describe('metadata por página pública', () => {
  const paginas = [
    { nombre: 'inicio', meta: inicio, ruta: '/' },
    { nombre: 'nosotros', meta: nosotros, ruta: '/nosotros' },
    { nombre: 'proyectos', meta: proyectos, ruta: '/proyectos' },
  ]

  it.each(paginas)('$nombre tiene title, description y OG propios', ({ meta, ruta }) => {
    expect(meta.description).toBeTruthy()
    expect(String(meta.description).length).toBeLessThanOrEqual(165)
    expect(meta.alternates?.canonical).toBe(ruta)
    expect(meta.openGraph?.url).toBe(ruta)
    expect(meta.openGraph?.title).toBeTruthy()
    expect(meta.openGraph?.description).toBeTruthy()
  })

  // Next.js fusiona la metadata de forma superficial: si la página define openGraph o twitter,
  // reemplaza los del layout. Por eso cada página debe traer completos los valores de compartido.
  it.each(paginas)('$nombre conserva imagen, tipo, idioma y card al compartirse', ({ meta }) => {
    const og = meta.openGraph as Record<string, unknown>
    const tw = meta.twitter as Record<string, unknown>
    expect(og.type).toBe('website')
    expect(og.locale).toBe('es_AR')
    expect(og.siteName).toBe('Folkode')
    expect(JSON.stringify(og.images)).toMatch(/\.png|\.jpg|\.webp/)
    expect(tw.card).toBe('summary')
    expect(JSON.stringify(tw.images)).toMatch(/\.png|\.jpg|\.webp/)
  })

  it('el title de nosotros y proyectos no repite la marca (la agrega el template)', () => {
    expect(String(nosotros.title)).not.toMatch(/Folkode/)
    expect(String(proyectos.title)).not.toMatch(/Folkode/)
  })

  it('las descriptions no se repiten entre páginas', () => {
    const d = paginas.map((p) => p.meta.description)
    expect(new Set(d).size).toBe(d.length)
  })

  it('el layout define OG por defecto en español de Argentina, con imagen', () => {
    expect(raiz.openGraph?.locale).toBe('es_AR')
    expect(raiz.openGraph?.siteName).toBe('Folkode')
    expect(JSON.stringify(raiz.openGraph?.images)).toMatch(/\.png|\.jpg|\.webp/)
    expect(raiz.title).toMatchObject({ template: '%s | Folkode' })
  })
})

describe('home', () => {
  it('incluye el JSON-LD de Organization', () => {
    const fuente = readFileSync(join(__dirname, '..', 'app', 'page.tsx'), 'utf8')
    expect(fuente).toContain('organizationJsonLd')
    expect(fuente).toContain('<JsonLd')
  })
})

describe('áreas privadas', () => {
  it('el admin sale con X-Robots-Tag noindex', async () => {
    const reglas = await nextConfig.headers!()
    const admin = reglas.find((r) => r.source === '/admin/:path*')
    expect(admin).toBeDefined()
    expect(admin!.headers).toEqual(
      expect.arrayContaining([{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }])
    )
  })
})
