/**
 * @jest-environment node
 */
import { publicService, REVALIDATE_SECONDS } from '@/services/public.service'
import { API_URL } from '@/services/api'

describe('publicService (#235)', () => {
  const originalFetch = global.fetch

  beforeEach(() => {
    global.fetch = jest.fn()
  })

  afterAll(() => {
    global.fetch = originalFetch
  })

  it('getProjects solicita /api/public/projects con revalidate', async () => {
    const mockProjects = [{ id: 'p1', title: 'Geomuseo' }]
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => mockProjects,
    })

    const data = await publicService.getProjects()
    expect(data).toEqual(mockProjects)
    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}/api/public/projects`,
      expect.objectContaining({
        next: { revalidate: REVALIDATE_SECONDS },
      })
    )
  })

  it('getProjects pasa featured=true si se indica', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [],
    })

    await publicService.getProjects({ featured: true })
    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}/api/public/projects?featured=true`,
      expect.anything()
    )
  })

  it('getProjects devuelve array vacío y no lanza excepción ante fallo de red', async () => {
    ;(global.fetch as jest.Mock).mockRejectedValueOnce(new TypeError('fetch failed'))

    const data = await publicService.getProjects()
    expect(data).toEqual([])
  })

  it('getTestimonials solicita /api/public/testimonials con revalidate', async () => {
    const mockTestimonials = [{ id: 't1', content: 'Excelente' }]
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => mockTestimonials,
    })

    const data = await publicService.getTestimonials()
    expect(data).toEqual(mockTestimonials)
    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}/api/public/testimonials`,
      expect.objectContaining({
        next: { revalidate: REVALIDATE_SECONDS },
      })
    )
  })

  it('getTeam solicita /api/public/team con revalidate', async () => {
    const mockTeam = [{ id: 'm1', name: 'Darío' }]
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => mockTeam,
    })

    const data = await publicService.getTeam()
    expect(data).toEqual(mockTeam)
    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}/api/public/team`,
      expect.objectContaining({
        next: { revalidate: REVALIDATE_SECONDS },
      })
    )
  })

  it('getProjectBySlug solicita /api/public/projects/:slug y maneja 404 retornando null', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({ error: 'No encontrado' }),
    })

    const data = await publicService.getProjectBySlug('no-existe')
    expect(data).toBeNull()
  })
})