import { textos } from '@/content/textos'
import type { Locale } from '@/i18n/rutas'
import Image from 'next/image'
import { FaGithub, FaLinkedin } from 'react-icons/fa'

const coreTeam = [
  {
    name: 'Darío Giménez',
    role: { es: 'Líder técnico, Scrum Master, desarrollo full stack, n8n y automatización', en: 'Tech Lead, Scrum Master, full stack development, n8n and automation' },
    image: '/Daro.webp',
    github: 'https://github.com/dgimenezdeveloper',
    linkedin: 'https://www.linkedin.com/in/daseg/',
  },
  {
    name: 'Laura Giménez',
    role: { es: 'Desarrollo backend', en: 'Backend development' },
    image: '/laura-gimenez.webp',
    github: 'https://github.com/Laura-gim',
  },
  {
    name: 'Celina Pereyra',
    role: { es: 'Desarrollo frontend, community manager y redes sociales', en: 'Frontend development, community manager and social media' },
    image: '/celi.webp',
    github: 'https://github.com/CelinaJP',
    linkedin: 'https://www.linkedin.com/in/celina-pereyra-2b4b6219b/',
  },
  {
    name: 'Federico Paál',
    role: { es: 'Líder de frontend', en: 'Frontend Lead' },
    image: '/fede.webp',
    github: 'https://github.com/FedericoPaal',
    linkedin: 'https://linkedin.com/in/federico-paal',
  },
  {
    name: 'Sasha Porchia',
    role: { es: 'Desarrollo frontend', en: 'Frontend development' },
    image: '/sasha.webp',
    github: 'https://github.com/SashaPorchia',
  },
  {
    name: 'Mauri Barreras',
    role: { es: 'Líder de backend', en: 'Backend Lead' },
    image: '/mauri.webp',
    github: 'https://github.com/MauricioBarreras',
    linkedin: 'https://www.linkedin.com/in/mauricio-barreras-235b8128a/',
  },
  {
    name: 'Facundo Dallera',
    role: { es: 'Desarrollo backend y frontend', en: 'Backend and frontend development' },
    image: '/dashi.webp',
    github: 'https://github.com/facudalle-dev',
  },
  {
    name: 'Agus Ovejero',
    role: { es: 'Testing, automatización de QA y calidad de código', en: 'Testing, QA automation and code quality' },
    image: '/Ovejero.webp',
    github: 'https://github.com/agustin-ovejero',
    linkedin: 'https://linkedin.com/in/agustin-ovejero',
  },
  {
    name: 'Gabriel Sosa',
    role: { es: 'Desarrollo backend', en: 'Backend development' },
    image: '/gabrielsosa.webp',
    github: 'https://github.com/OGabrielSosa',
  },
]

export default function Team({ locale = 'es' }: { locale?: Locale }) {
  const t = textos(locale).equipo

  return (
    <section id="equipo" className="py-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="text-center mb-12">
          <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase mb-2 block">
            {t.antetitulo}
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[var(--color-text-primary)] mb-4">
            {t.titulo}
          </h2>
          <p className="text-[var(--color-text-secondary)] text-base max-w-2xl mx-auto">
            {t.bajada}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {coreTeam.map((member) => (
            <div
              key={member.name}
              className="card-clean p-4 flex flex-col items-center text-center"
            >
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-[var(--color-border-subtle)] mb-3 bg-[var(--color-bg-elevated)]">
                <Image
                  src={member.image}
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
                {member.role[locale]}
              </p>

              <div className="flex gap-1 mt-auto">
                {member.github && (
                  <a
                    href={member.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="grid h-11 min-w-11 place-items-center text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
                    aria-label={t.de('GitHub', member.name)}
                  >
                    <FaGithub size={16} />
                  </a>
                )}
                {member.linkedin && (
                  <a
                    href={member.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="grid h-11 min-w-11 place-items-center text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
                    aria-label={t.de('LinkedIn', member.name)}
                  >
                    <FaLinkedin size={16} />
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