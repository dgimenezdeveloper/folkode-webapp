import { describe, it, expect } from '@jest/globals';
import { correnLasPruebasConBase } from './helpers/db.js';

describe('cuándo corren las pruebas que usan base (#223)', () => {
  it('sin base configurada se omiten en una máquina local', () => {
    expect(correnLasPruebasConBase({})).toBe(false);
  });

  it('en CI corren siempre, así la falta de base hace fallar', () => {
    expect(correnLasPruebasConBase({ CI: 'true' })).toBe(true);
  });

  it('con cualquier base configurada corren, y la guardia de `_test` decide', () => {
    expect(correnLasPruebasConBase({ TEST_DATABASE_URL: 'postgresql://h/a_test' })).toBe(true);
    expect(correnLasPruebasConBase({ DATABASE_URL: 'postgresql://h/desarrollo' })).toBe(true);
  });
});
