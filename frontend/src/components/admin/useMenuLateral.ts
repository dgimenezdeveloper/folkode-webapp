import { useEffect, useSyncExternalStore } from 'react'

const CLAVE = 'folkode-admin-menu-plegado'
const ANCHO_ESCRITORIO = 1024
/** Franja del borde que queda libre para el gesto «Atrás» del celular. */
const MARGEN_BORDE = 40
const RECORRIDO_MINIMO = 70

const oyentes = new Set<() => void>()
// Respaldo para cuando el navegador no deja guardar.
let enMemoria: boolean | null = null

function leer() {
  if (enMemoria !== null) return enMemoria
  try {
    return localStorage.getItem(CLAVE) === '1'
  } catch {
    return false
  }
}

function suscribir(avisar: () => void) {
  oyentes.add(avisar)
  return () => {
    oyentes.delete(avisar)
  }
}

/** Estado plegado del menú de escritorio; se recuerda en este navegador. */
export function useMenuPlegado() {
  const plegado = useSyncExternalStore(suscribir, leer, () => false)
  const alternar = () => {
    try {
      localStorage.setItem(CLAVE, plegado ? '0' : '1')
      enMemoria = null
    } catch {
      // Sin almacenamiento, la elección dura hasta recargar.
      enMemoria = !plegado
    }
    oyentes.forEach((avisar) => avisar())
  }
  return [plegado, alternar] as const
}

/** Campos y zonas que se desplazan de costado usan el gesto para lo suyo. */
function usaElGesto(destino: EventTarget | null) {
  if (!(destino instanceof Element)) return false
  // Con un diálogo abierto, tampoco sobre su fondo.
  if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return true
  if (destino.closest('input, textarea, select, [contenteditable="true"]')) return true
  for (let el: Element | null = destino; el; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true
  }
  return false
}

/** Por debajo de 1024 px, llama a `abrir` al deslizar el dedo de izquierda a derecha. */
export function useDeslizarParaAbrir(abrir: () => void, activo: boolean) {
  useEffect(() => {
    if (!activo) return
    let inicio: { x: number; y: number } | null = null
    const empezar = (e: TouchEvent) => {
      const dedo = e.touches[0]
      const sirve =
        e.touches.length === 1 &&
        window.innerWidth < ANCHO_ESCRITORIO &&
        dedo.clientX >= MARGEN_BORDE &&
        !usaElGesto(e.target)
      inicio = sirve ? { x: dedo.clientX, y: dedo.clientY } : null
    }
    const terminar = (e: TouchEvent) => {
      const desde = inicio
      inicio = null
      if (!desde) return
      const dx = e.changedTouches[0].clientX - desde.x
      const dy = Math.abs(e.changedTouches[0].clientY - desde.y)
      if (dx >= RECORRIDO_MINIMO && dy < dx / 2) abrir()
    }
    document.addEventListener('touchstart', empezar, { passive: true })
    document.addEventListener('touchend', terminar, { passive: true })
    return () => {
      document.removeEventListener('touchstart', empezar)
      document.removeEventListener('touchend', terminar)
    }
  }, [abrir, activo])
}
