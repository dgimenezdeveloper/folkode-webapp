import Link from 'next/link'
import Image from 'next/image'
import { FaGithub, FaInstagram, FaLinkedin, FaWhatsapp } from 'react-icons/fa'
import { MdEmail } from 'react-icons/md'
import { EMAIL_DE_CONTACTO } from '@/lib/contacto'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] py-12">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">

          <div className="sm:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <Image
                src="/folkode-logo.webp"
                alt="Logo de Folkode"
                width={36}
                height={36}
                className="object-contain"
              />
              <span className="text-xl font-bold text-[var(--color-text-primary)]">Folkode</span>
            </div>
            <p className="text-sm text-[var(--color-text-secondary)] max-w-sm leading-relaxed">
              Software factory colaborativa argentina. Desarrollamos soluciones digitales a medida con foco en arquitectura escalable y comunicación directa.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[var(--color-text-primary)] uppercase tracking-wider mb-4">
              Navegación
            </h3>
            <ul className="space-y-2 text-sm text-[var(--color-text-secondary)]">
              <li><Link href="/#inicio" className="hover:text-[var(--color-brand-green)]">Inicio</Link></li>
              <li><Link href="/#servicios" className="hover:text-[var(--color-brand-green)]">Servicios</Link></li>
              <li><Link href="/proyectos" className="hover:text-[var(--color-brand-green)]">Proyectos</Link></li>
              <li><Link href="/nosotros" className="hover:text-[var(--color-brand-green)]">Historia institucional</Link></li>
              <li><Link href="/#contacto" className="hover:text-[var(--color-brand-green)]">Contacto</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[var(--color-text-primary)] uppercase tracking-wider mb-4">
              Canales
            </h3>
            <ul className="space-y-3 text-sm text-[var(--color-text-secondary)]">
              <li>
                <a href={`mailto:${EMAIL_DE_CONTACTO}`} className="flex items-center gap-2 hover:text-[var(--color-brand-green)]">
                  <MdEmail className="w-4 h-4 text-[var(--color-brand-green)]" />
                  <span className="break-all">{EMAIL_DE_CONTACTO}</span>
                </a>
              </li>
              <li>
                <a href="https://wa.me/541162193426" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-[var(--color-brand-green)]">
                  <FaWhatsapp className="w-4 h-4 text-[var(--color-brand-green)]" />
                  <span>+54 11 6219-3426</span>
                </a>
              </li>
            </ul>

            <div className="flex gap-3 mt-4">
              <a
                href="https://github.com/FolkodeGroup"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                aria-label="GitHub"
              >
                <FaGithub size={16} />
              </a>
              <a
                href="https://www.linkedin.com/in/folkode"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                aria-label="LinkedIn"
              >
                <FaLinkedin size={16} />
              </a>
              <a
                href="https://www.instagram.com/fol.kode"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                aria-label="Instagram"
              >
                <FaInstagram size={16} />
              </a>
            </div>
          </div>

        </div>

        <div className="pt-6 border-t border-[var(--color-border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--color-text-muted)]">
          <p>© {currentYear} Folkode. Todos los derechos reservados.</p>
          <p>Hecho en Argentina · Software colaborativo</p>
        </div>
      </div>
    </footer>
  )
}