import Link from 'next/link'
import { ArrowRight, CheckCircle2 } from 'lucide-react'

export default function Hero() {
  return (
    <section
      id="inicio"
      className="relative pt-32 pb-16 md:pt-40 md:pb-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-canvas)]"
    >
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="flex flex-col items-center text-center">

          {/* Eyebrow sobrio y tipográfico */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-brand-moss)] text-xs font-semibold uppercase tracking-wider mb-6">
            Software Factory Colaborativa · Argentina
          </div>

          {/* H1 sin gradientes ni efectos artificiales */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[var(--color-text-primary)] max-w-4xl leading-[1.15] mb-6 font-display">
            Desarrollamos soluciones de software a la medida de tu proyecto
          </h1>

          {/* Subtítulo con propuesta de valor concreta */}
          <p className="text-base sm:text-xl text-[var(--color-text-secondary)] max-w-2xl leading-relaxed mb-10">
            Acompañamos a empresas y emprendedores en la creación de aplicaciones web, plataformas de gestión y automatizaciones con código limpio, arquitectura escalable y comunicación directa.
          </p>

          {/* CTAs principales: 1 Principal ("Contanos tu proyecto") y 1 Secundario ("Ver casos") */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto mb-14">
            <Link
              href="#contacto"
              className="btn btn-primary w-full sm:w-auto text-base px-8 py-3.5 shadow-subtle"
            >
              Contanos tu proyecto
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>

            <Link
              href="#proyectos"
              className="btn btn-outline w-full sm:w-auto text-base px-8 py-3.5"
            >
              Ver casos de estudio
            </Link>
          </div>

          {/* Tira de confianza / pilares de trabajo */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-[var(--color-border-subtle)] w-full max-w-3xl text-left sm:text-center">
            <div className="flex items-center sm:justify-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[var(--color-brand-moss)] shrink-0" />
              <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                100% Código a medida
              </span>
            </div>
            <div className="flex items-center sm:justify-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[var(--color-brand-moss)] shrink-0" />
              <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                Metodología ágil sin burocracia
              </span>
            </div>
            <div className="flex items-center sm:justify-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[var(--color-brand-moss)] shrink-0" />
              <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                Soporte y evolución continua
              </span>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}