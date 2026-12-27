'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import { textos } from '@/content/textos'
import { otroIdioma, rutaDe, type Locale } from '@/i18n/rutas'

export default function Navbar({ locale = 'es' }: { locale?: Locale }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const t = textos(locale).nav
  const otro = otroIdioma(usePathname() ?? '/')
  const navLinks = [
    { href: '/#inicio', label: t.inicio },
    { href: '/#servicios', label: t.servicios },
    { href: '/#proyectos', label: t.proyectos },
    { href: '/#como-trabajamos', label: t.comoTrabajamos },
    { href: '/nosotros', label: t.historia },
    { href: '/#contacto', label: t.contacto },
  ].map(({ href, label }) => ({ href: rutaDe(locale, href), label }))
  const contacto = rutaDe(locale, '/#contacto')

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[var(--color-bg-base)]/95 border-b border-[var(--color-border-subtle)] py-4">
      <nav className="container mx-auto px-4 sm:px-6 flex items-center justify-between">
        <Link href={rutaDe(locale, '/')} className="flex items-center gap-3">
          <Image
            src="/Folkode_Logo_Normal_Black_Costado.webp"
            alt={t.logo}
            width={120}
            height={40}
            className="object-contain"
            loading="eager"
          />
        </Link>

        {/* Enlaces Desktop */}
        <div className="hidden lg:flex items-center gap-6">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-brand-green)] transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Cambio de idioma: queda a la vista con el menú desplegado o plegado. */}
          <Link
            href={otro.href}
            hrefLang={otro.locale}
            lang={otro.locale}
            aria-label={t.otroIdioma}
            className="grid h-10 min-w-10 place-items-center rounded-md border border-[var(--color-border-subtle)] px-2 text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-brand-green)]"
          >
            {otro.locale.toUpperCase()}
          </Link>

          {/* CTA */}
          <div className="hidden lg:block">
            <Link href={contacto} className="btn btn-primary text-xs px-5 py-2.5">
              {t.cta}
            </Link>
          </div>

          {/* Botón Mobile */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 text-[var(--color-text-primary)]"
            aria-label={isMobileMenuOpen ? t.cerrar : t.abrir}
            aria-expanded={isMobileMenuOpen}
            aria-controls="menu-movil"
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {/* Menú Mobile Desplegable */}
      {isMobileMenuOpen && (
        <div id="menu-movil" className="lg:hidden bg-[var(--color-bg-surface)] border-b border-[var(--color-border-subtle)] px-6 py-6 space-y-4">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className="block text-base font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-brand-green)]"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-2">
            <Link
              href={contacto}
              onClick={() => setIsMobileMenuOpen(false)}
              className="btn btn-primary w-full text-sm"
            >
              {t.cta}
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}