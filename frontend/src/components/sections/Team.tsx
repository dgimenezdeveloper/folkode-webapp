import { textos } from '@/content/textos'
import type { Locale } from '@/i18n/rutas'
import Image from 'next/image'
import { FaGithub, FaLinkedin, FaTwitter } from 'react-icons/fa'
import type { PublicTeamMember } from '@/services/public.service'

const DEFAULT_AVATAR = '/images/avatars/default-avatar.webp'

interface TeamProps {
  locale?: Locale
  miembros?: PublicTeamMember[]
}

export default function Team({ locale = 'es', miembros = [] }: TeamProps) {
  const t = textos(locale).equipo

  if (miembros.length === 0) {
    return null
  }

  return (
    <section id="equipo" className="py-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="text-center mb-12">
          <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase mb-2 block">
            {t.antetitulo}
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display text-[var(--color-text-primary)] mb-4">
            {t.titulo}
          </h2>
          <p className="text-[var(--color-text-secondary)] text-base max-w-2xl mx-auto">
            {t.bajada}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {miembros.map((member) => (
            <div
              key={member.id}
              className="card-clean p-4 flex flex-col items-center text-center"
            >
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-[var(--color-border-subtle)] mb-3 bg-[var(--color-bg-elevated)]">
                <Image
                  src={member.image || DEFAULT_AVATAR}
                  alt={member.name}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </div>

              <h3 className="text-sm font-bold text-[var(--color-text-primary)] mb-1 leading-snug">
                {member.name}
              </h3>
              <p className="text-xs text-[var(--color-brand-green)] mb-3 leading-tight">
                {member.role}
              </p>

              <div className="flex gap-1 mt-auto">
                {member.github && (
                  <a
                    href={member.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="grid h-11 min-w-11 place-items-center text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-brand-moss rounded-sm"
                    aria-label={t.de('GitHub', member.name)}
                  >
                    <FaGithub size={16} aria-hidden="true" />
                  </a>
                )}
                {member.linkedin && (
                  <a
                    href={member.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="grid h-11 min-w-11 place-items-center text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-brand-moss rounded-sm"
                    aria-label={t.de('LinkedIn', member.name)}
                  >
                    <FaLinkedin size={16} aria-hidden="true" />
                  </a>
                )}
                {member.twitter && (
                  <a
                    href={member.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="grid h-11 min-w-11 place-items-center text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-brand-moss rounded-sm"
                    aria-label={t.de('Twitter', member.name)}
                  >
                    <FaTwitter size={16} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}