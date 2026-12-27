/**
 * @jest-environment node
 */
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'

const FRONTEND = resolve(__dirname, '../..')
const pkg = JSON.parse(readFileSync(resolve(FRONTEND, 'package.json'), 'utf8'))

describe('package.json del frontend', () => {
  it('no tiene scripts que apunten a archivos inexistentes', () => {
    const comandos: string[] = [...Object.values<string>(pkg.scripts), pkg.prisma?.seed ?? '']
    const faltantes = comandos
      .flatMap((comando) => comando.split(/\s+/))
      .filter((parte) => parte.endsWith('.ts') && !existsSync(resolve(FRONTEND, parte)))

    expect(faltantes).toEqual([])
  })

  it('no depende de @prisma/adapter-pg', () => {
    expect({ ...pkg.dependencies, ...pkg.devDependencies }).not.toHaveProperty(['@prisma/adapter-pg'])
  })

  describe('dependencias no usadas y de base de datos (#220)', () => {
    const dependencias = { ...pkg.dependencies, ...pkg.devDependencies }

    it('no depende de Prisma ni de adaptadores de base de datos ni librerías obsoletas', () => {
      const paquetesProhibidos = [
        'prisma',
        '@prisma/client',
        '@prisma/adapter-better-sqlite3',
        '@prisma/adapter-pg',
        '@auth/prisma-adapter',
        'better-sqlite3',
        '@types/better-sqlite3',
        'pg',
        '@types/pg',
        'bcryptjs',
        '@types/bcryptjs',
        'date-fns',
        'swiper',
        'framer-motion',
      ]
      for (const paquete of paquetesProhibidos) {
        expect(dependencias).not.toHaveProperty([paquete])
      }
    })

    it('no tiene scripts de base de datos (db:*)', () => {
      const scriptsDb = Object.keys(pkg.scripts || {}).filter((s) => s.startsWith('db:'))
      expect(scriptsDb).toEqual([])
    })

    it('next y eslint-config-next están alineados', () => {
      expect(pkg.dependencies.next).toBe(pkg.devDependencies['eslint-config-next'])
    })
  })
})

describe('configuración del frontend (#220)', () => {
  const leer = (archivo: string) => readFileSync(resolve(FRONTEND, archivo), 'utf8')

  it('no depende de tsx, que solo usaban los scripts db:*', () => {
    expect({ ...pkg.dependencies, ...pkg.devDependencies }).not.toHaveProperty(['tsx'])
  })

  it('el ejemplo de entorno trae las variables que pide el README', () => {
    expect(leer('.env.example')).toMatch(/^NEXT_PUBLIC_API_URL=/m)
    expect(leer('.env.example')).toMatch(/^AUTH_SECRET=/m)
  })

  it('next dev no crea archivos para agentes en la copia de trabajo', () => {
    expect(leer('next.config.ts')).toMatch(/agentRules:\s*false/)
    expect(leer('next.config.ts')).toMatch(/agentUpgrade:\s*false/)
  })
})
