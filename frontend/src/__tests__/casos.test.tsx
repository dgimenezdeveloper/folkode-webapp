import fs from 'fs'
import path from 'path'
import { render, screen } from '@testing-library/react'
import Home from '@/app/page'
import { casos } from '@/content/casos'

jest.mock('@/services/contact.service', () => ({ contactService: { sendMessage: jest.fn() } }))

const PUBLIC = path.join(__dirname, '../../public')

describe('contenido de los casos (#238)', () => {
  it('hay cuatro casos con slug único', () => {
    expect(casos.map((c) => c.slug)).toEqual(['el-arca-gym', 'plataforma-logistica', 'margenx', 'gymflow'])
  })

  it('solo la plataforma de logística es confidencial y no tiene capturas ni enlace', () => {
    const confidenciales = casos.filter((c) => c.confidencial)
    expect(confidenciales.map((c) => c.slug)).toEqual(['plataforma-logistica'])
    expect(confidenciales[0].capturas).toEqual([])
    expect(confidenciales[0].enlace).toBeUndefined()
  })

  it('cada captura existe en public/ y pesa hasta 300 KB', () => {
    for (const { src } of casos.flatMap((c) => c.capturas)) {
      const { size } = fs.statSync(path.join(PUBLIC, src))
      expect(size).toBeGreaterThan(0)
      expect(size).toBeLessThanOrEqual(300 * 1024)
    }
  })

  it('el inicio enlaza cada caso desde la sección #proyectos', () => {
    const { container } = render(<Home />)
    const seccion = container.querySelector('#proyectos')!
    expect(screen.getByRole('heading', { name: 'Casos de estudio' })).toBeInTheDocument()
    const destinos = [...seccion.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    for (const { slug } of casos) expect(destinos).toContain(`/proyectos/${slug}`)
  })
})
