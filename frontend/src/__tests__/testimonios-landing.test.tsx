import { render, screen, fireEvent } from '@testing-library/react'
import Testimonials from '@/components/sections/Testimonials'
import type { PublicTestimonial } from '@/services/public.service'

const mockTestimonios: PublicTestimonial[] = [
  {
    id: 't1',
    content: 'Gran trabajo en nuestra plataforma web institucional.',
    rating: 5,
    featured: true,
    createdAt: '2026-01-10T10:00:00.000Z',
    client: {
      name: 'Giuliana Mancuso',
      company: 'RadioGo',
      avatar: '/images/avatars/giuliana.webp',
    },
  },
  {
    id: 't2',
    content: 'El software de gestión resolvió nuestro flujo de stock.',
    rating: 4,
    featured: false,
    createdAt: '2026-02-15T12:00:00.000Z',
    client: {
      name: 'Carlos Fernández',
      company: 'Luminova',
      avatar: null,
    },
  },
]

describe('Testimonios en la landing (#235)', () => {
  it('renderiza el testimonio actual con calificación y cliente', () => {
    render(<Testimonials locale="es" testimonios={mockTestimonios} />)

    expect(screen.getByRole('region', { name: 'Comentarios de clientes' })).toBeInTheDocument()
    expect(screen.getByText(/Gran trabajo en nuestra plataforma web/i)).toBeInTheDocument()
    expect(screen.getByText('Giuliana Mancuso')).toBeInTheDocument()
    expect(screen.getByText('RadioGo')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '5 de 5 estrellas' })).toBeInTheDocument()
  })

  it('permite avanzar al siguiente testimonio con botón accesible', () => {
    render(<Testimonials locale="es" testimonios={mockTestimonios} />)

    const nextBtn = screen.getByRole('button', { name: 'Siguiente testimonio' })
    fireEvent.click(nextBtn)

    expect(screen.getByText(/El software de gestión resolvió nuestro flujo/i)).toBeInTheDocument()
    expect(screen.getByText('Carlos Fernández')).toBeInTheDocument()
  })

  it('no renderiza nada cuando la lista de testimonios está vacía', () => {
    const { container } = render(<Testimonials locale="es" testimonios={[]} />)
    expect(container.firstChild).toBeNull()
  })

  it('los controles interactivos cumplen con el tamaño táctil de accesibilidad', () => {
    render(<Testimonials locale="es" testimonios={mockTestimonios} />)

    const prevBtn = screen.getByRole('button', { name: 'Anterior testimonio' })
    const nextBtn = screen.getByRole('button', { name: 'Siguiente testimonio' })
    expect(prevBtn).toHaveClass('h-11')
    expect(nextBtn).toHaveClass('h-11')
  })
})