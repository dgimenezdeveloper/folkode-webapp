import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { Caso } from '@/content/casos'
import DiagramaGenerico from './DiagramaGenerico'

export default function TarjetaDeCaso({ caso, prioridad = false }: { caso: Caso; prioridad?: boolean }) {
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
          <DiagramaGenerico />
        )}
        {portada?.rotulo && (
          <p className="absolute bottom-2 left-2 rounded-md bg-[var(--color-bg-base)] px-2 py-1 text-xs font-semibold text-[var(--color-text-primary)]">
            {portada.rotulo}
          </p>
        )}
      </div>
      <div className="p-5 sm:p-6 flex flex-col flex-1 gap-3">
        <p className="text-xs font-semibold text-[var(--color-brand-green)]">{caso.estado}</p>
        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">{caso.nombre}</h3>
        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{caso.queEs}</p>
        <Link
          href={`/proyectos/${caso.slug}`}
          className="mt-auto inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-brand-green)]"
        >
          Ver el caso de {caso.nombre}
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}
