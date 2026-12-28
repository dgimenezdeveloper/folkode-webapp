import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { Caso } from '@/content/casos'
import DiagramaGenerico from './DiagramaGenerico'
import { textos } from '@/content/textos'
import { rutaDe, type Locale } from '@/i18n/rutas'

export default function TarjetaDeCaso({ caso, prioridad = false, locale = 'es' }: { caso: Caso; prioridad?: boolean; locale?: Locale }) {
  const portada = caso.capturas[0]

  return (
    <article className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] overflow-hidden flex flex-col">
      <div className="relative aspect-[2/1] bg-[var(--color-bg-elevated)] border-b border-[var(--color-border-subtle)]">
        {portada ? (
          <Image
            src={portada.src}
            alt={portada.alt}
            fill
            priority={prioridad}
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover object-left-top"
          />
        ) : (
          <DiagramaGenerico locale={locale} />
        )}
      </div>
      <div className="p-5 sm:p-6 flex flex-col flex-1 gap-3">
        <p className="text-xs font-semibold text-[var(--color-brand-green)]">{caso.estado}</p>
        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">{caso.nombre}</h3>
        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{caso.queEs}</p>
        <Link
          href={rutaDe(locale, `/proyectos/${caso.slug}`)}
          className="mt-auto inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-brand-green)]"
        >
          {textos(locale).casos.verCaso(caso.nombre)}
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}
