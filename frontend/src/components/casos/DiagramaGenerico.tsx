// Para los casos bajo confidencialidad: muestra la forma de la solución sin pantallas reales.
const PIEZAS = ['Equipo del cliente', 'Aplicación web', 'API', 'Base de datos']

export default function DiagramaGenerico() {
  return (
    <ol
      aria-label="Esquema general de la solución"
      className="absolute inset-0 flex flex-col sm:flex-row items-center justify-center gap-2 p-4"
    >
      {PIEZAS.map((pieza) => (
        <li
          key={pieza}
          className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)] text-center"
        >
          {pieza}
        </li>
      ))}
    </ol>
  )
}
