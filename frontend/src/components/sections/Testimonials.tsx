'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion, AnimatePresence } from 'motion/react'
import { Star, ChevronLeft, ChevronRight, Quote } from 'lucide-react'
import type { PublicTestimonial } from '@/services/public.service'
import { textos } from '@/content/textos'
import { rutaDe, type Locale } from '@/i18n/rutas'

const DEFAULT_AVATAR = '/images/avatars/default-avatar.webp'

interface TestimonialsProps {
  locale?: Locale
  testimonios?: PublicTestimonial[]
}

export default function Testimonials({
  locale = 'es',
  testimonios = [],
}: TestimonialsProps) {
  const t = textos(locale).testimonios
  const [currentIndex, setCurrentIndex] = useState(0)
  const [direction, setDirection] = useState(0)

  const items = testimonios
  const total = items.length

  const nextTestimonial = useCallback(() => {
    if (total <= 1) return
    setDirection(1)
    setCurrentIndex((prev) => (prev + 1) % total)
  }, [total])

  const prevTestimonial = useCallback(() => {
    if (total <= 1) return
    setDirection(-1)
    setCurrentIndex((prev) => (prev - 1 + total) % total)
  }, [total])

  useEffect(() => {
    if (total <= 1) return
    const interval = setInterval(nextTestimonial, 7000)
    return () => clearInterval(interval)
  }, [nextTestimonial, total])

  if (total === 0) {
    return null
  }

  const current = items[currentIndex]

  const variants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 250 : -250,
      opacity: 0,
      position: 'absolute' as const,
      zIndex: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      position: 'relative' as const,
      zIndex: 1,
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -250 : 250,
      opacity: 0,
      position: 'absolute' as const,
      zIndex: 0,
    }),
  }

  return (
    <section
      id="testimonios"
      aria-label={t.titulo}
      className="py-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface)] relative overflow-hidden flex flex-col items-center justify-center"
    >
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl relative z-10 flex flex-col items-center">
        <div className="text-center mb-16 max-w-2xl">
          <span className="text-xs font-semibold text-[var(--color-brand-moss)] tracking-wider uppercase mb-2 block">
            {t.antetitulo}
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display text-[var(--color-text-primary)] mb-4">
            {t.titulo}
          </h2>
          <p className="text-[var(--color-text-secondary)] text-base">
            {t.bajada}
          </p>
        </div>

        <div className="relative max-w-3xl w-full mx-auto flex flex-col items-center">
          <div className="relative rounded-2xl p-6 sm:p-10 min-h-[340px] flex flex-col bg-[var(--color-canvas)] border border-[var(--color-border-default)] shadow-card items-center justify-center w-full">
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-[var(--color-brand-moss)] text-[var(--color-text-inverse)] flex items-center justify-center shadow-subtle border-2 border-[var(--color-surface)]">
              <Quote className="w-5 h-5" aria-hidden="true" />
            </div>

            <AnimatePresence mode="sync" custom={direction} initial={false}>
              <motion.div
                key={current.id}
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.25, ease: 'easeInOut' }}
                className="flex flex-col items-center justify-center flex-1 w-full text-center pt-4"
              >
                <div
                  className="flex justify-center gap-1 mb-4"
                  role="img"
                  aria-label={`${current.rating} de 5 estrellas`}
                >
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      size={18}
                      className={
                        i < current.rating
                          ? 'text-[var(--color-status-warning)] fill-[var(--color-status-warning)]'
                          : 'text-[var(--color-border-subtle)]'
                      }
                      aria-hidden="true"
                    />
                  ))}
                </div>

                <blockquote className="text-base sm:text-lg lg:text-xl text-[var(--color-text-primary)] leading-relaxed font-medium max-w-2xl mx-auto my-2">
                  &ldquo;{current.content}&rdquo;
                </blockquote>

                <div className="flex flex-col items-center gap-2 mt-6">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] shrink-0">
                    <Image
                      src={current.client.avatar || DEFAULT_AVATAR}
                      alt={current.client.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[var(--color-text-primary)] m-0">
                      {current.client.name}
                    </p>
                    {current.client.company && (
                      <p className="text-xs text-[var(--color-text-secondary)] m-0">
                        {current.client.company}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {total > 1 && (
            <div className="flex items-center justify-center gap-6 mt-8">
              <button
                type="button"
                onClick={prevTestimonial}
                className="grid h-11 min-w-11 place-items-center rounded-full bg-[var(--color-canvas)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border-subtle)] text-[var(--color-text-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-brand-moss cursor-pointer"
                aria-label={t.anterior}
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>

              <div className="flex gap-2">
                {items.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setDirection(i > currentIndex ? 1 : -1)
                      setCurrentIndex(i)
                    }}
                    className={`min-h-11 min-w-11 grid place-items-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-brand-moss rounded-full`}
                    aria-label={t.irAlTestimonio(i + 1)}
                    aria-current={i === currentIndex ? 'true' : undefined}
                  >
                    <span
                      className={`block rounded-full transition-all ${
                        i === currentIndex
                          ? 'bg-[var(--color-brand-moss)] w-8 h-2'
                          : 'bg-[var(--color-border-default)] w-2 h-2 hover:bg-[var(--color-text-secondary)]'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={nextTestimonial}
                className="grid h-11 min-w-11 place-items-center rounded-full bg-[var(--color-canvas)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border-subtle)] text-[var(--color-text-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-brand-moss cursor-pointer"
                aria-label={t.siguiente}
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div className="text-center mt-12">
          <p className="text-[var(--color-text-secondary)] text-sm mb-4">
            {t.pregunta}
          </p>
          <Link
            href={rutaDe(locale, '/#contacto')}
            className="btn btn-primary px-8 py-3.5 text-sm"
          >
            {t.cta}
          </Link>
        </div>
      </div>
    </section>
  )
}