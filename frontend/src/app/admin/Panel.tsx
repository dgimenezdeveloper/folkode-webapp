'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession, SessionProvider } from 'next-auth/react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  Home,
  Folder,
  Users,
  DollarSign,
  MessageSquare,
  MessageSquareQuote,
  UsersRound,
  LogOut,
  Menu,
  X,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink
} from 'lucide-react'
import { signOut } from 'next-auth/react'
import { ToastProvider } from '@/components/admin/Toast'
import { useDeslizarParaAbrir, useMenuPlegado } from '@/components/admin/useMenuLateral'
import { puedeVerRutaAdmin, rutaInicioAdmin } from '@/lib/auth/permisos'

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: Home },
  { name: 'Proyectos', href: '/admin/proyectos', icon: Folder },
  { name: 'Clientes', href: '/admin/clientes', icon: Users },
  { name: 'Finanzas', href: '/admin/finanzas', icon: DollarSign },
  { name: 'Mensajes', href: '/admin/mensajes', icon: MessageSquare },
  { name: 'Testimonios', href: '/admin/testimonios', icon: MessageSquareQuote },
  { name: 'Equipo', href: '/admin/equipo', icon: UsersRound },
]

function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [plegado, alternarPlegado] = useMenuPlegado()
  const [pista, setPista] = useState<{ texto: string; top: number; saliendo?: boolean } | null>(null)
  // La pista se oculta con demora, para que el mouse llegue del ícono a ella sin que desaparezca.
  const conservarPista = () => setPista((actual) => actual && { ...actual, saliendo: false })
  const soltarPista = () => setPista((actual) => actual && { ...actual, saliendo: true })
  useEffect(() => {
    if (!pista?.saliendo) return
    const espera = setTimeout(() => setPista(null), 150)
    return () => clearTimeout(espera)
  }, [pista])
  useDeslizarParaAbrir(useCallback(() => setSidebarOpen(true), []), pathname !== '/admin/login')

  useEffect(() => {
    const cerrarPista = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPista(null)
    }
    document.addEventListener('keydown', cerrarPista)
    return () => document.removeEventListener('keydown', cerrarPista)
  }, [])

  const pathSegments = pathname.split('/').filter(Boolean)

  useEffect(() => {
    if (status === 'unauthenticated' && pathname !== '/admin/login') {
      router.push('/admin/login')
    }
  }, [status, router, pathname])

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin'
    return pathname.startsWith(href)
  }

  const closeSidebar = () => setSidebarOpen(false)

  if (pathname === '/admin/login') return <>{children}</>
  if (status === 'loading') return null

  const role = session?.user?.role
  const visibleNavigation = navigation.filter((item) =>
    puedeVerRutaAdmin(item.href, role)
  )

  // Con el menú plegado, cada ícono se nombra y muestra su nombre al lado. La pista va fuera
  // del menú porque este recorta lo que sobresale al desplazarse.
  const conPista = (texto: string) => {
    if (!plegado) return {}
    const mostrar = (e: React.SyntheticEvent<HTMLElement>) => {
      const { top, height } = e.currentTarget.getBoundingClientRect()
      setPista({ texto, top: top + height / 2 })
    }
    const ocultar = () => setPista(null)
    return { 'aria-label': texto, onMouseEnter: mostrar, onFocus: mostrar, onMouseLeave: soltarPista, onBlur: ocultar }
  }
  const oculto = plegado ? 'lg:hidden' : ''
  const centrado = plegado ? 'lg:justify-center lg:px-0' : ''

  return (
    <div className="min-h-screen bg-[#060912] flex font-sans selection:bg-[#86A869]/30">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Menú lateral: fijo al alto de la pantalla y con desplazamiento propio */}
      <aside
        onScroll={() => setPista(null)}
        className={`
          fixed top-0 left-0 z-40 h-dvh w-64 overflow-y-auto overscroll-contain bg-[#0f1520]/95 border-r border-[#1e2a3a] transform transition-all duration-300 ease-out flex flex-col backdrop-blur-2xl
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full max-lg:invisible'}
          ${plegado ? 'lg:w-20' : 'lg:w-72'}
          lg:translate-x-0
        `}
      >
        <div className={`h-20 lg:h-24 shrink-0 flex items-center justify-between px-4 md:px-5 ${plegado ? 'lg:justify-center lg:px-0' : 'lg:px-8'}`}>
          <Link href={rutaInicioAdmin(role)} onClick={closeSidebar} className="flex items-center gap-3 lg:gap-4 group rounded-2xl" {...conPista('Inicio del panel')}>
            <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-2xl bg-gradient-to-tr from-[#86A869] to-[#3383B7] p-[1px] shadow-2xl shadow-[#86A869]/20">
              <div className="w-full h-full rounded-[14px] bg-[#0f1520] flex items-center justify-center">
                <Image src="/folkode-logo.webp" alt="Folkode" width={24} height={24} />
              </div>
            </div>
            <div className={`flex flex-col ${oculto}`}>
              <span className="text-white font-black text-lg lg:text-xl tracking-tight">Folkode</span>
              <span className="text-[9px] lg:text-[10px] text-[#86A869] font-bold tracking-[2px] lg:tracking-[3px] uppercase opacity-80">Admin Panel</span>
            </div>
          </Link>

          <button
            onClick={closeSidebar}
            className="lg:hidden p-2 text-gray-300 hover:text-white bg-white/5 rounded-xl transition-colors"
            aria-label="Cerrar navegación lateral"
          >
            <X size={18} />
          </button>
        </div>

        <nav className={`flex-1 px-3 py-4 lg:py-6 border-b border-[#1e2a3a] ${plegado ? 'lg:px-2' : 'lg:px-4'}`}>
          <ul className="space-y-2">
            {visibleNavigation.map((item) => {
              const active = isActive(item.href)
              return (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    onClick={closeSidebar}
                    aria-current={active ? 'page' : undefined}
                    className={`
                      flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 ${centrado}
                      ${active
                        ? 'bg-[#86A869]/10 text-white ring-1 ring-[#86A869]/40'
                        : 'text-gray-300 hover:text-white hover:bg-white/5'}
                    `}
                    {...conPista(item.name)}
                  >
                    <item.icon className={`w-5 h-5 shrink-0 ${active ? 'text-[#86A869]' : ''}`} />
                    <span className={`text-sm tracking-wide ${active ? 'font-bold' : 'font-medium'} ${oculto}`}>{item.name}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className={`shrink-0 p-3 md:p-4 ${plegado ? 'lg:p-2' : ''}`}>
          <button
            type="button"
            onClick={() => {
              setPista(null)
              alternarPlegado()
            }}
            className={`hidden lg:flex items-center gap-3 w-full mb-3 px-4 py-3 rounded-xl text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors ${centrado}`}
            {...conPista(plegado ? 'Desplegar menú' : 'Plegar menú')}
          >
            {plegado ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            <span className={oculto}>{plegado ? 'Desplegar menú' : 'Plegar menú'}</span>
          </button>

          <div className={`bg-[#10182a] rounded-2xl p-3 md:p-4 border border-[#1e2a3a] ${plegado ? 'lg:p-1' : ''}`}>
            <div className={`flex items-center gap-3 mb-3 ${centrado}`}>
              <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-[#86A869] to-[#3383B7] flex items-center justify-center text-white font-black text-sm">
                {session?.user?.name?.charAt(0) || 'A'}
              </div>
              <div className={`flex-1 min-w-0 ${oculto}`}>
                <p className="text-white text-[13px] font-bold truncate leading-none mb-1">{session?.user?.name || 'Administrador'}</p>
                <p className="text-gray-300 text-[11px] truncate">{session?.user?.email || 'admin@folkode.com.ar'}</p>
              </div>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: '/admin/login' })}
              className="flex items-center justify-center gap-2.5 w-full py-2.5 rounded-xl bg-white/5 hover:bg-red-500/10 border border-white/5 hover:border-red-500/20 text-gray-300 hover:text-red-400 transition-all duration-300 font-bold text-[11px]"
              {...conPista('Cerrar sesión')}
            >
              <LogOut size={14} />
              <span className={oculto}>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </aside>

      {plegado && pista && (
        <div
          role="tooltip"
          style={{ top: pista.top }}
          onMouseEnter={conservarPista}
          onMouseLeave={soltarPista}
          className="fixed left-[5.5rem] z-50 hidden lg:block -translate-y-1/2 whitespace-nowrap rounded-lg border border-[#1e2a3a] bg-[#10182a] px-3 py-1.5 text-sm text-white shadow-xl"
        >
          {pista.texto}
        </div>
      )}

      {/* Main Area */}
      <div className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-300 ${plegado ? 'lg:pl-20' : 'lg:pl-72'}`}>
        <header className="h-16 md:h-18 lg:h-20 px-4 md:px-6 lg:px-8 flex items-center justify-between bg-[#0f1520]/90 backdrop-blur-2xl border-b border-[#1e2a3a] sticky top-0 z-30">
          <div className="flex items-center gap-3 md:gap-4 lg:gap-6">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2.5 md:p-3 text-gray-300 hover:text-white bg-white/5 rounded-xl md:rounded-2xl transition-colors" aria-label="Abrir navegación lateral" aria-expanded={sidebarOpen}>
              <Menu size={20} />
            </button>

            <nav className="hidden sm:flex items-center gap-2 md:gap-3 text-xs md:text-sm">
              <span className="text-gray-300 font-medium">Panel</span>
              {pathSegments.slice(1).map((segment, i) => (
                <div key={segment} className="flex items-center gap-2 md:gap-3">
                  <ChevronRight className="text-gray-400" size={14} />
                  <span className={`capitalize font-bold tracking-tight ${i === pathSegments.length - 2 ? 'text-[#86A869]' : 'text-gray-300'}`}>
                    {/* El detalle de un mensaje no muestra su identificador interno. */}
                    {pathSegments[i] === 'mensajes' ? 'Detalle' : segment.replace(/-/g, ' ')}
                  </span>
                </div>
              ))}
            </nav>
          </div>

          <Link
            href="/"
            target="_blank"
            className="group flex items-center justify-center gap-2 md:gap-3 px-4 md:px-5 lg:px-6 h-9 md:h-10 rounded-full bg-gradient-to-r from-[#86A869] to-[#3383B7] text-[#060912] font-black text-[10px] md:text-[11px] tracking-[0.18em] shadow-lg shadow-[#86A869]/20 hover:scale-[1.05] transition-all duration-300 whitespace-nowrap"
          >
            <span className="inline-flex items-center justify-center h-full pt-[0.5px]">VER SITIO</span>
            <ExternalLink size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-5 lg:p-10">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ToastProvider>
        <AdminLayoutContent>{children}</AdminLayoutContent>
      </ToastProvider>
    </SessionProvider>
  )
}