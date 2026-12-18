import { describe, it, expect } from '@jest/globals';

// Detrás del proxy de la VPS, sin trust proxy todas las visitas comparten la IP del proxy
// y el límite de contacto (#213) sería global.
process.env.TRUST_PROXY = '1';
const { leerTrustProxy } = await import('../src/utils/trustProxy.js');
const { app } = await import('../src/app.js');

describe('TRUST_PROXY (#213)', () => {
  it('configura trust proxy con la cantidad de saltos', () => {
    expect(app.get('trust proxy')).toBe(1);
  });
});

describe('leerTrustProxy [RV286-M2]', () => {
  it('acepta solo enteros no negativos', () => {
    expect(leerTrustProxy('1')).toBe(1);
    expect(leerTrustProxy('0')).toBe(0);
    expect(leerTrustProxy('2')).toBe(2);
  });

  it('sin valor no configura nada', () => {
    expect(leerTrustProxy(undefined)).toBeUndefined();
    expect(leerTrustProxy('')).toBeUndefined();
  });

  it('rechaza con un mensaje claro lo que no es un entero no negativo', () => {
    for (const valor of ['true', 'false', '-1', '1.5', 'abc', '10.0.0.1']) {
      expect(() => leerTrustProxy(valor)).toThrow(/TRUST_PROXY debe ser un entero/);
    }
  });
});
