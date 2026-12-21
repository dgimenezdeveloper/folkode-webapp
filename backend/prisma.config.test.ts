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
  const pkg = JSON.parse(
    readFileSync(resolve(BACKEND, 'package.json'), 'utf8'),
  );
  const todas = { ...pkg.dependencies, ...pkg.devDependencies };

  it('prisma y @prisma/client usan la misma versión', () => {
    expect(todas['@prisma/client']).toBe(todas.prisma);
  });

  it('está en Prisma 7 con el adapter de Postgres en la misma versión', () => {
    const mayor = (v: string) => v.replace(/^[^\d]*/, '').split('.')[0];
    expect(mayor(todas.prisma)).toBe('7');
    expect(todas['@prisma/adapter-pg']).toBe(todas.prisma);
  });

  it('fuerza effect sin la vulnerabilidad de la CLI de Prisma', () => {
    expect(pkg.overrides?.effect).toBeDefined();
  });
});

describe('schema.prisma', () => {
  const schema = readFileSync(resolve(BACKEND, 'prisma/schema.prisma'), 'utf8');

  it('no declara la url de la base (en Prisma 7 vive en prisma.config.ts)', () => {
    const datasource = schema.match(/datasource\s+db\s*{[^}]*}/)?.[0] ?? '';
    expect(datasource).not.toMatch(/\burl\s*=/);
  });

  it('la url de la base sale de prisma.config.ts', () => {
    expect((config as any).datasource?.url).toBeTruthy();
  });
});
