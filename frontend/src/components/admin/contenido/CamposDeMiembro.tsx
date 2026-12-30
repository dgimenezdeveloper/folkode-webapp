'use client'

import type { MiembroAdmin, MiembroDatos } from '@/lib/db/contenido'
import { Campo, Casilla, claseDeCampo, type Errores } from './Formulario'

export function datosDeMiembro(form: FormData): MiembroDatos {
  const texto = (campo: string) => String(form.get(campo) ?? '')
  return {
    name: texto('name'),
    role: texto('role'),
    bio: texto('bio'),
    image: texto('image'),
    github: texto('github'),
    linkedin: texto('linkedin'),
    twitter: texto('twitter'),
    order: Number(form.get('order')),
    active: form.has('active'),
  }
}

const ENLACES = [
  ['github', 'GitHub'],
  ['linkedin', 'LinkedIn'],
  ['twitter', 'Twitter / X'],
] as const

export function CamposDeMiembro({ errores, inicial }: { errores: Errores; inicial?: MiembroAdmin }) {
  const entrada = (nombre: keyof MiembroAdmin, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input
      id={nombre} name={nombre} defaultValue={String(inicial?.[nombre] ?? '')}
      {...errores.fieldProps(nombre)} {...extra} className={claseDeCampo}
    />
  )

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Campo nombre="name" etiqueta="Nombre *" errores={errores}>{entrada('name', { required: true })}</Campo>
        <Campo nombre="role" etiqueta="Puesto *" errores={errores}>{entrada('role', { required: true })}</Campo>
      </div>
      <Campo nombre="bio" etiqueta="Presentación" errores={errores}>
        <textarea id="bio" name="bio" rows={4} defaultValue={inicial?.bio ?? ''} {...errores.fieldProps('bio')} className={claseDeCampo} />
      </Campo>
      <Campo nombre="image" etiqueta="Foto (URL o ruta del sitio)" errores={errores}>{entrada('image')}</Campo>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {ENLACES.map(([nombre, etiqueta]) => (
          <Campo key={nombre} nombre={nombre} etiqueta={etiqueta} errores={errores}>
            {entrada(nombre, { type: 'url', placeholder: 'https://' })}
          </Campo>
        ))}
      </div>
      <Campo nombre="order" etiqueta="Orden (el menor va primero)" errores={errores}>
        <input id="order" name="order" type="number" min={0} max={9999} inputMode="numeric"
          defaultValue={inicial?.order ?? 0} {...errores.fieldProps('order')} className={claseDeCampo} />
      </Campo>
      <Casilla nombre="active" etiqueta="Visible en el sitio" marcada={inicial?.active ?? true} />
    </>
  )
}
