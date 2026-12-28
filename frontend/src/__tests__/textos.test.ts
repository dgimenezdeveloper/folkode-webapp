import { es } from '@/content/textos/es'
import { en } from '@/content/textos/en'

// #233: la landing habla en voz propia, sin frases hechas.
const FRASES_GENERICAS = [
  /líneas de código perfectas/i,
  /soluciones integrales/i,
  /alto rendimiento/i,
  /alto impacto/i,
  /excelencia/i,
  /high[- ]performance/i,
  /high[- ]impact/i,
  /excellence/i,
]

describe('copy de la landing', () => {
  it.each([
    ['español', es],
    ['inglés', en],
  ])('no usa frases genéricas en %s', (_idioma, textos) => {
    const todo = JSON.stringify(textos)
    expect(FRASES_GENERICAS.filter((frase) => frase.test(todo))).toEqual([])
  })
})
