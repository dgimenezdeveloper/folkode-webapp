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
      ]
      for (const paquete of paquetesProhibidos) {
        expect(dependencias).not.toHaveProperty([paquete])
      }
    })

    it('no tiene scripts de base de datos (db:*)', () => {
      const scriptsDb = Object.keys(pkg.scripts || {}).filter((s) => s.startsWith('db:'))
      expect(scriptsDb).toEqual([])
    })

    it('next y eslint-config-next están alineados en la versión 16.5.1', () => {
      expect(pkg.dependencies.next).toBe('16.5.1')
      expect(pkg.devDependencies['eslint-config-next']).toBe('16.5.1')
    })
  })
})