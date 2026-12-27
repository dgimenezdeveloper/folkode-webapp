import Image from 'next/image'
import { FaGithub, FaLinkedin } from 'react-icons/fa'

const coreTeam = [
  {
    name: 'Darío Giménez',
    role: 'Líder técnico, Scrum Master, desarrollo full stack, n8n y automatización',
    image: '/Daro.webp',
    github: 'https://github.com/dgimenezdeveloper',
    linkedin: 'https://www.linkedin.com/in/daseg/',
  },
  {
    name: 'Laura Giménez',
    role: 'Desarrollo backend',
    image: '/laura-gimenez.webp',
    github: 'https://github.com/Laura-gim',
  },
  {
    name: 'Celina Pereyra',
    role: 'Desarrollo frontend, community manager y redes sociales',
    image: '/celi.webp',
    github: 'https://github.com/CelinaJP',
    linkedin: 'https://www.linkedin.com/in/celina-pereyra-2b4b6219b/',
  },
  {
    name: 'Federico Paál',
    role: 'Líder de frontend',
    image: '/fede.webp',
    github: 'https://github.com/FedericoPaal',
    linkedin: 'https://linkedin.com/in/federico-paal',
  },
  {
    name: 'Sasha Porchia',
    role: 'Desarrollo frontend',
    image: '/sasha.webp',
    github: 'https://github.com/SashaPorchia',
  },
  {
    name: 'Mauri Barreras',
    role: 'Líder de backend',
    image: '/mauri.webp',
    github: 'https://github.com/MauricioBarreras',
    linkedin: 'https://www.linkedin.com/in/mauricio-barreras-235b8128a/',
  },
  {
    name: 'Facundo Dallera',
    role: 'Desarrollo backend y frontend',
    image: '/dashi.webp',
    github: 'https://github.com/facudalle-dev',
  },
  {
    name: 'Agus Ovejero',
    role: 'Testing, automatización de QA y calidad de código',
    image: '/Ovejero.webp',
    github: 'https://github.com/agustin-ovejero',
    linkedin: 'https://linkedin.com/in/agustin-ovejero',
  },
  {
    name: 'Gabriel Sosa',
    role: 'Desarrollo backend',
    image: '/gabrielsosa.webp',
    github: 'https://github.com/OGabrielSosa',
  },
]

export default function Team() {
  return (
    <section id="equipo" className="py-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="text-center mb-12">
          <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase mb-2 block">
            El Equipo
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[var(--color-text-primary)] mb-4">
            Quiénes hacemos Folkode
          </h2>
          <p className="text-[var(--color-text-secondary)] text-base max-w-2xl mx-auto">
            Desarrolladores, diseñadores y arquitectos con pasión por la excelencia técnica y el trabajo colaborativo.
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
                {member.role}
              </p>

              <div className="flex gap-2.5 mt-auto">
                {member.github && (
                  <a
                    href={member.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors p-1"
                    aria-label={`GitHub de ${member.name}`}
                  >
                    <FaGithub size={16} />
                  </a>
                )}
                {member.linkedin && (
                  <a
                    href={member.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors p-1"
                    aria-label={`LinkedIn de ${member.name}`}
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