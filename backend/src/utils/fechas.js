export const fechaDeHoyEnArgentina = (ahora = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(ahora);

/**
 * Límites del mes en curso en Argentina. Las fechas de las transacciones se guardan como
 * medianoche UTC del día elegido: el corte es en UTC y `hasta` queda afuera.
 */
export function rangoDelMes(ahora = new Date()) {
  const desde = new Date(`${fechaDeHoyEnArgentina(ahora).slice(0, 7)}-01T00:00:00Z`);
  const hasta = new Date(desde);
  hasta.setUTCMonth(hasta.getUTCMonth() + 1);
  return { desde, hasta };
}
