import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import config from './prisma.config';

const BACKEND = __dirname;

describe('prisma.config.ts', () => {
  it('apunta el seed a un archivo que existe', () => {
    const seed = config.migrations?.seed ?? '';
    const archivo = seed.split(/\s+/).find((parte) => parte.endsWith('.ts'));

    expect(archivo).toBeDefined();
    expect(existsSync(resolve(BACKEND, archivo as string))).toBe(true);
  });
});

describe('versiones de Prisma', () => {
  const pkg = JSON.parse(readFileSync(resolve(BACKEND, 'package.json'), 'utf8'));
  const todas = { ...pkg.dependencies, ...pkg.devDependencies };

  it('prisma y @prisma/client usan la misma versión', () => {
    expect(todas['@prisma/client']).toBe(todas.prisma);
  });

  it('no depende de @prisma/adapter-pg', () => {
    expect(todas['@prisma/adapter-pg']).toBeUndefined();
  });
});
