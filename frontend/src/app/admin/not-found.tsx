import Link from 'next/link'

export default function NoEncontradaEnElPanel() {
  return (
    <div className="py-24 text-center space-y-4">
      <h1 className="text-2xl font-display font-bold text-text-primary">No encontramos este registro</h1>
      <p className="text-text-secondary">Puede que se haya borrado o que la dirección esté mal escrita.</p>
      <Link href="/admin" className="btn btn-primary px-6 py-3 text-sm">
        Volver al panel
      </Link>
    </div>
  )
}
