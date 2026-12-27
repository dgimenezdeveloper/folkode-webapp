/**
 * Middleware para configurar cabeceras de Cache-Control públicas en respuestas exitosas (2xx)
 * y en la revalidación (304), que reemplaza la cabecera de la copia guardada.
 * En respuestas de error (4xx y 5xx) asigna 'no-store' para evitar que se guarden en caché.
 * @param {number} segundos Duración máxima en segundos.
 */
export function cacheControl(segundos = 120) {
  return (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD') {
      const originalWriteHead = res.writeHead;
      res.writeHead = function (statusCode, ...args) {
        const code =
          typeof statusCode === 'number' ? statusCode : res.statusCode;
        if ((code >= 200 && code < 300) || code === 304) {
          res.setHeader(
            'Cache-Control',
            `public, max-age=${segundos}, stale-while-revalidate=${segundos * 2}`,
          );
        } else {
          res.setHeader('Cache-Control', 'no-store');
        }
        return originalWriteHead.call(this, statusCode, ...args);
      };
    }
    next();
  };
}
