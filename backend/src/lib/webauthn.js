import { leerCorsOrigins } from '../middlewares/cors.js';

export const NOMBRE_DEL_SITIO = 'Folkode';

// Sitios desde los que se puede usar la huella: PANEL_URL y los orígenes de CORS. Nunca salen del pedido.
export function origenesDelPanel(env = process.env) {
  return [env.PANEL_URL, ...leerCorsOrigins(env.CORS_ORIGINS)].filter(Boolean).flatMap((url) => {
    try {
      return [new URL(url).origin];
    } catch {
      return [];
    }
  });
}

// La llave queda atada al dominio: se usa el del pedido solo si está en la lista.
export function rpIdPara(origen) {
  const permitidos = origenesDelPanel();
  return new URL(permitidos.includes(origen) ? origen : permitidos[0]).hostname;
}

export const rpIdsPermitidos = () => origenesDelPanel().map((o) => new URL(o).hostname);
