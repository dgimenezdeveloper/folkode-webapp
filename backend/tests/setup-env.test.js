import { describe, it, expect, afterEach } from '@jest/globals';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { cargarEntornoDePruebas } = createRequire(import.meta.url)('./setup-env.cjs');

describe('entorno de las pruebas (#223)', () => {
  let raiz;
  const conArchivos = (archivos) => {
    raiz = mkdtempSync(join(tmpdir(), 'entorno-'));
    for (const [nombre, contenido] of Object.entries(archivos)) writeFileSync(join(raiz, nombre), contenido);
    return raiz;
  };
  afterEach(() => rmSync(raiz, { recursive: true, force: true }));

  it('de .env solo toma TEST_DATABASE_URL: las claves y la base de desarrollo no entran', () => {
    const env = {};
    cargarEntornoDePruebas(
      conArchivos({
        '.env': 'BREVO_API_KEY=clave\nDATABASE_URL=postgresql://h/dev\nTEST_DATABASE_URL=postgresql://h/a_test\n',
      }),
      env,
    );
    expect(env).toEqual({
      TEST_DATABASE_URL: 'postgresql://h/a_test',
      DATABASE_URL: 'postgresql://h/a_test',
    });
  });

  it('el entorno gana sobre .env.test, y .env.test sobre .env', () => {
    const archivos = {
      '.env.test': 'TEST_DATABASE_URL=postgresql://h/b_test\n',
      '.env': 'TEST_DATABASE_URL=postgresql://h/c_test\n',
    };
    const env = {};
    cargarEntornoDePruebas(conArchivos(archivos), env);
    expect(env.DATABASE_URL).toBe('postgresql://h/b_test');

    const definido = { TEST_DATABASE_URL: 'postgresql://h/d_test' };
    cargarEntornoDePruebas(raiz, definido);
    expect(definido.DATABASE_URL).toBe('postgresql://h/d_test');
  });
});
