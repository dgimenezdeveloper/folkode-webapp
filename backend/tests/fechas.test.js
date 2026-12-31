import { fechaDeHoyEnArgentina, rangoDelMes } from '../src/utils/fechas.js';

describe('mes en curso para el dashboard (#333)', () => {
  it('a las 23:00 del 31/12 en Argentina sigue siendo diciembre', () => {
    const ahora = new Date('2027-01-01T02:00:00Z');

    expect(fechaDeHoyEnArgentina(ahora)).toBe('2026-12-31');
    expect(rangoDelMes(ahora)).toEqual({
      desde: new Date('2026-12-01T00:00:00Z'),
      hasta: new Date('2027-01-01T00:00:00Z'),
    });
  });

  it('incluye el día 1, que se guarda a medianoche UTC', () => {
    const { desde } = rangoDelMes(new Date('2027-01-15T12:00:00Z'));

    expect(desde).toEqual(new Date('2027-01-01'));
  });
});
