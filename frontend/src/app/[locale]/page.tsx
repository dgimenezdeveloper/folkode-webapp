import type { Metadata } from 'next'
import JsonLd from '@/components/seo/JsonLd'
import { metadataDe, organizationJsonLd, webSiteJsonLd } from '@/lib/seo'
import { notFound } from 'next/navigation'
import { esLocale } from '@/i18n/rutas'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import Hero from '@/components/sections/Hero'
import Services from '@/components/sections/Services'
import Projects from '@/components/sections/Projects'
import AboutUs from '@/components/sections/AboutUs'
import Contact from '@/components/sections/Contact'
import Testimonials from '@/components/sections/Testimonials'
import { publicService } from '@/services/public.service'

type Props = { params: Promise<{ locale: string }> }

export const dynamicParams = false
export const revalidate = 120

async function idioma(params: Props['params']) {
  const { locale } = await params
  if (!esLocale(locale)) notFound()
  return locale
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return metadataDe(await idioma(params), 'inicio')
}

export default async function Home({ params }: Props) {
  const locale = await idioma(params)
  const testimonios = await publicService.getTestimonials()

  return (
    <>
      <JsonLd data={organizationJsonLd(locale)} />
      <JsonLd data={webSiteJsonLd(locale)} />
      <Navbar locale={locale} />
      <main id="contenido" tabIndex={-1}>
        {/* 1. Hero */}
        <Hero locale={locale} />
        {/* 2. Casos de estudio */}
        <Projects locale={locale} />
        {/* 3. Qué hacemos */}
        <Services locale={locale} />
        {/* 4. Cómo trabajamos */}
        <AboutUs locale={locale} />
        {/* 5. Testimonios administrados desde el panel */}
        <Testimonials locale={locale} testimonios={testimonios} />
        {/* 6. Contacto */}
        <Contact locale={locale} />
      </main>
      <Footer locale={locale} />
    </>
  )
}