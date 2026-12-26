'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { ProjectCategory, ProjectStatus } from '@/lib/db/types'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'

const categoryLabels: Record<ProjectCategory, string> = {
    ECOMMERCE: 'E-commerce',
    LANDING_PAGE: 'Landing Page',
    CORPORATIVO: 'Corporativo',
    MULTIMEDIA: 'Multimedia',
    WEB: 'Web',
    SOFTWARE: 'Software'
}

const statusLabels: Record<ProjectStatus, string> = {
    IN_DEVELOPMENT: 'En desarrollo',
    COMPLETED: 'Completado',
    MAINTENANCE: 'Mantenimiento',
    PAUSED: 'Pausado'
}

export default function ProjectsFilters() {
    const router = useRouter()
    const searchParams = useSearchParams()

    const category = searchParams.get('category') || ''
    const status = searchParams.get('status') || ''
    const from = searchParams.get('from') || ''
    const urlSearch = searchParams.get('search') || ''
    const [search, setSearch] = useState(urlSearch)
    const [vista, setVista] = useState(urlSearch)
    const [enviada, setEnviada] = useState(urlSearch)

    // Si la búsqueda de la URL cambia desde afuera (el menú, «Atrás»), el campo la sigue.
    // La que envió este componente no pisa lo que se sigue escribiendo.
    if (urlSearch !== vista) {
        setVista(urlSearch)
        if (urlSearch !== enviada) {
            setSearch(urlSearch)
            setEnviada(urlSearch)
        }
    }

    // La última URL pedida: mientras la página carga, `window.location` sigue siendo la anterior.
    const pedida = useRef<string | null>(null)
    useEffect(() => { pedida.current = null }, [searchParams])

    const updateParams = useCallback((values: {
        search?: string
        category?: string
        status?: string
        from?: string
    }) => {
        const params = new URLSearchParams(pedida.current ?? window.location.search)

        if (values.search !== undefined) {
            const trimmed = values.search.trim()
            setEnviada(trimmed)
            if (trimmed) {
                params.set('search', trimmed)
            } else {
                params.delete('search')
            }
        }

        if (values.category !== undefined) {
            if (values.category) {
                params.set('category', values.category)
            } else {
                params.delete('category')
            }
        }

        if (values.status !== undefined) {
            if (values.status) {
                params.set('status', values.status)
            } else {
                params.delete('status')
            }
        }

        if (values.from !== undefined) {
            if (values.from) {
                params.set('from', values.from)
            } else {
                params.delete('from')
            }
        }

        params.delete('page')

        pedida.current = params.toString()
        router.replace(`?${pedida.current}`)
    }, [router])

    useEffect(() => {
        if (search.trim() === urlSearch.trim()) return

        const timeout = setTimeout(() => {
            updateParams({ search })
        }, 400)

        return () => clearTimeout(timeout)
    }, [search, updateParams, urlSearch, searchParams])

    return (
        <>
            <div className="w-full lg:w-[25%] flex flex-col items-start flex-1 md:flex-initial">
                <label htmlFor="buscar-proyectos" className="w-fit min-h-7 text-gray-300">
                    Buscar proyectos / clientes:
                </label>
                <div className="relative w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" />
                    <input
                        id="buscar-proyectos"
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Buscar proyectos o clientes..."
                        className="w-full bg-surface-elevated rounded-sm border border-border-subtle pl-10 pr-10 py-2.5 text-text-primary rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-moss transition-colors placeholder:text-text-muted"
                    />
                    {search && (
                        <button
                            onClick={() => {
                                setSearch('')
                                updateParams({ search: '' })
                            }}
                            className="absolute right-3 cursor-pointer top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition"
                            type="button"
                            aria-label="Limpiar búsqueda"
                        >
                            <X className="w-5 h-5" aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>
            <div className="flex flex-col">
                <label htmlFor="filtro-categoria" className="w-fit h-7 text-text-secondary">
                    Filtrar por categoría:
                </label>

                <select
                    id="filtro-categoria"
                    value={category}
                    onChange={(e) => {
                        const value = e.target.value
                        updateParams({ category: value })
                    }}
                    className="px-2 py-2.5 border active:outline-none bg-surface-elevated text-text-primary border-border-subtle rounded-sm"
                >
                    <option value="">Todas las categorías</option>

                    {Object.entries(categoryLabels).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                    ))}
                </select>
            </div>

            <div className="flex flex-col">
                <label htmlFor="filtro-estado" className="w-fit h-7 text-text-secondary">
                    Filtrar por estado:
                </label>

                <select
                    id="filtro-estado"
                    value={status}
                    onChange={(e) => {
                        const value = e.target.value
                        updateParams({ status: value })
                    }}
                    className="px-2 py-2.5 border active:outline-none bg-surface-elevated text-text-primary border-border-subtle rounded-sm"
                >
                    <option value="">Todos los estados</option>

                    {Object.entries(statusLabels).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                    ))}
                </select>
            </div>

            <div className="flex flex-col">
                <label htmlFor="filtro-desde" className="w-fit h-7 text-text-secondary">
                    Fecha desde:
                </label>

                <input
                    id="filtro-desde"
                    type="date"
                    value={from}
                    onChange={(e) => {
                        const value = e.target.value
                        updateParams({ from: value })
                    }}
                    className="px-2 py-2.5 border active:outline-none bg-surface-elevated text-text-primary border-border-subtle rounded-sm"
                />
            </div>
        </>
    )
}