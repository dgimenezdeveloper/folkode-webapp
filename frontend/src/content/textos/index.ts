import type { Locale } from '@/i18n/rutas'
import { es, type Textos } from './es'
import { en } from './en'

export type { Textos }
export const textos = (locale: Locale): Textos => (locale === 'en' ? en : es)
