import { textos } from '@/content/textos'
import { rutaDe, type Locale } from '@/i18n/rutas'
import Link from 'next/link'
import Image from 'next/image'
import { FaGithub, FaInstagram, FaLinkedin, FaWhatsapp } from 'react-icons/fa'
import { MdEmail } from 'react-icons/md'
import { EMAIL_DE_CONTACTO } from '@/lib/contacto'

export default function Footer({ locale = 'es' }: { locale?: Locale }) {
  const t = textos(locale).pie
  const nav = textos(locale).nav
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] py-12">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">

          <div className="sm:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <Image
                src="/folkode-logo.webp"
                alt={t.logo}
                width={36}
                height={36}
                className="object-contain"
              />
              <span className="text-xl font-bold text-[var(--color-text-primary)]">Folkode</span>
            </div>
            <p className="text-sm text-[var(--color-text-secondary)] max-w-sm leading-relaxed">
              {t.lema}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[var(--color-text-primary)] uppercase tracking-wider mb-4">
              {t.navegacion}
            </h3>
            <ul className="text-sm text-[var(--color-text-secondary)]">
              <li><Link href={rutaDe(locale, '/#inicio')} className="inline-flex min-h-11 min-w-11 items-center hover:text-[var(--color-brand-green)]">{nav.inicio}</Link></li>
              <li><Link href={rutaDe(locale, '/proyectos')} className="inline-flex min-h-11 min-w-11 items-center hover:text-[var(--color-brand-green)]">{nav.proyectos}</Link></li>
              <li><Link href={rutaDe(locale, '/#servicios')} className="inline-flex min-h-11 min-w-11 items-center hover:text-[var(--color-brand-green)]">{nav.servicios}</Link></li>
              <li><Link href={rutaDe(locale, '/nosotros')} className="inline-flex min-h-11 min-w-11 items-center hover:text-[var(--color-brand-green)]">{t.historia}</Link></li>
              <li><Link href={rutaDe(locale, '/#contacto')} className="inline-flex min-h-11 min-w-11 items-center hover:text-[var(--color-brand-green)]">{nav.contacto}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[var(--color-text-primary)] uppercase tracking-wider mb-4">
              {t.canales}
            </h3>
            <ul className="text-sm text-[var(--color-text-secondary)]">
              <li>
                <a href={`mailto:${EMAIL_DE_CONTACTO}`} className="flex min-h-11 items-center gap-2 hover:text-[var(--color-brand-green)]">
                  <MdEmail className="w-4 h-4 text-[var(--color-brand-green)]" />
                  <span className="break-all">{EMAIL_DE_CONTACTO}</span>
                </a>
              </li>
              <li>
                <a href="https://wa.me/541162193426" target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-2 hover:text-[var(--color-brand-green)]">
                  <FaWhatsapp className="w-4 h-4 text-[var(--color-brand-green)]" />
                  <span>+54 11 6219-3426</span>
                </a>
              </li>
            </ul>

            <div className="flex gap-2 mt-3">
              <a
                href="https://github.com/FolkodeGroup"
                target="_blank"
                rel="noopener noreferrer"
                className="grid h-11 min-w-11 place-items-center rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                aria-label="GitHub"
              >
                <FaGithub size={16} />
              </a>
              <a
                href="https://www.linkedin.com/in/folkode"
                target="_blank"
                rel="noopener noreferrer"
                className="grid h-11 min-w-11 place-items-center rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                aria-label="LinkedIn"
              >
                <FaLinkedin size={16} />
              </a>
              <a
                href="https://www.instagram.com/fol.kode"
                target="_blank"
                rel="noopener noreferrer"
                className="grid h-11 min-w-11 place-items-center rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                aria-label="Instagram"
              >
                <FaInstagram size={16} />
              </a>
            </div>
          </div>

        </div>

        <div className="pt-6 border-t border-[var(--color-border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--color-text-muted)]">
          <p>© {currentYear} Folkode. {t.derechos}</p>
          <p>{t.hecho}</p>
        </div>
      </div>
    </footer>
  )
}