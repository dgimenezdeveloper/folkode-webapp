'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Menu, X } from 'lucide-react'

const navLinks = [
  { href: '/#inicio', label: 'Inicio' },
  { href: '/#servicios', label: 'Servicios' },
  { href: '/#proyectos', label: 'Proyectos' },
  { href: '/#como-trabajamos', label: 'Cómo trabajamos' },
  { href: '/nosotros', label: 'Historia' },
  { href: '/#contacto', label: 'Contacto' },
]

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[var(--color-bg-base)]/95 border-b border-[var(--color-border-subtle)] py-4">
      <nav className="container mx-auto px-4 sm:px-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/Folkode_Logo_Normal_Black_Costado.webp"
            alt="Logo de Folkode"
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

        {/* CTA */}
        <div className="hidden lg:block">
          <Link
            href="/#contacto"
            className="btn btn-primary text-xs px-5 py-2.5"
          >
            Contanos tu proyecto
          </Link>
        </div>

        {/* Botón Mobile */}
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="lg:hidden p-2 text-[var(--color-text-primary)]"
          aria-label={isMobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={isMobileMenuOpen}
          aria-controls="menu-movil"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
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
              href="/#contacto"
              onClick={() => setIsMobileMenuOpen(false)}
              className="btn btn-primary w-full text-sm"
            >
              Contanos tu proyecto
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}