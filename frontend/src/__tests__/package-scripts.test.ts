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
})
