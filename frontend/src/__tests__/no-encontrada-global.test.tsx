import { headers } from 'next/headers'
import NoEncontradaGlobal, { generateMetadata } from '@/app/global-not-found'

jest.mock('next/headers', () => ({ headers: jest.fn() }))
jest.mock('next/font/local', () => () => ({ variable: 'fuente', className: 'fuente' }))
jest.mock('../app/globals.css', () => ({}))

const pedidoCon = (idioma: string | null) =>
  jest.mocked(headers).mockResolvedValue(new Headers(idioma ? { 'X-NEXT-INTL-LOCALE': idioma } : {}) as never)

// El 404 se arma en el servidor: el idioma sale del encabezado que pone el proxy.
describe('404 global (#341)', () => {
  it.each([
    ['en', 'en', 'Page not found | Folkode'],
    ['es', 'es', 'Página no encontrada | Folkode'],
    [null, 'es', 'Página no encontrada | Folkode'],
    ['zz', 'es', 'Página no encontrada | Folkode'],
  ])('con el idioma %s sale en %s', async (encabezado, idioma, titulo) => {
    pedidoCon(encabezado)
    const documento = await NoEncontradaGlobal()
    expect(documento.props.lang).toBe(idioma)
    expect(documento.props.children.props.locale).toBe(idioma)
    const metadata = await generateMetadata()
    expect(metadata.title).toBe(titulo)
    expect(metadata.icons).toMatchObject({ icon: '/icon.png' })
  })
})
