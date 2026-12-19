import type { Metadata } from 'next'
import JsonLd from '@/components/seo/JsonLd'
import { organizationJsonLd, webSiteJsonLd } from '@/lib/seo'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import Hero from '@/components/sections/Hero'
import Services from '@/components/sections/Services'
import Projects from '@/components/sections/Projects'
import AboutUs from '@/components/sections/AboutUs'
import Team from '@/components/sections/Team'
import History from '@/components/sections/History'
import Contact from '@/components/sections/Contact'

const TITULO = 'Folkode | Software Factory Colaborativa Argentina'
const DESCRIPCION =
  'Software factory colaborativa argentina: desarrollamos aplicaciones web, plataformas de gestión, e-commerce y automatizaciones a la medida de tu proyecto.'

export const metadata: Metadata = {
  title: { absolute: TITULO },
  description: DESCRIPCION,
  alternates: { canonical: '/' },
  openGraph: { title: TITULO, description: DESCRIPCION, url: '/' },
  twitter: { title: TITULO, description: DESCRIPCION },
}

export default function Home() {
  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={webSiteJsonLd()} />
      <Navbar />
      <main>
        {/* 1. Hero */}
        <Hero />
        {/* 2. Qué hacemos */}
        <Services />
        {/* 3. Casos destacados (3) */}
        <Projects />
        {/* 4. Cómo trabajamos */}
        <AboutUs />
        {/* 5. Equipo (compacto) */}
        <Team />
        {/* 6. Historia (resumida con enlace a /nosotros) */}
        <History />
        {/* 7. Contacto */}
        <Contact />
      </main>
      <Footer />
    </>
  )
}