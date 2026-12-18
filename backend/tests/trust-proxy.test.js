import { describe, it, expect } from '@jest/globals';

// Detrás del proxy de la VPS, sin trust proxy todas las visitas comparten la IP del proxy
// y el límite de contacto (#213) sería global.
process.env.TRUST_PROXY = '1';
const { app } = await import('../src/app.js');

describe('TRUST_PROXY (#213)', () => {
  it('configura trust proxy con la cantidad de saltos', () => {
    expect(app.get('trust proxy')).toBe(1);
  });
});
