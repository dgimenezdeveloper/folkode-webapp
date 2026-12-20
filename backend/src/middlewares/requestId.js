import { randomUUID } from 'node:crypto';
import { contextoDeRequest } from '../lib/contexto.js';
import { logger } from '../lib/logger.js';

// Solo se acepta un id del cliente con forma simple; si no, se genera uno (evita inyectar texto en los logs).
const ID_VALIDO = /^[A-Za-z0-9._-]{1,64}$/;

export function requestId(req, res, next) {
  const entrante = req.get('x-request-id');
  req.id = entrante && ID_VALIDO.test(entrante) ? entrante : randomUUID();
  res.setHeader('X-Request-Id', req.id);

  const inicio = process.hrtime.bigint();
  res.on('finish', () => {
    contextoDeRequest.run({ reqId: req.id }, () => {
      logger.info(
        {
          method: req.method,
          url: req.originalUrl.split('?')[0],
          status: res.statusCode,
          ms: Number(process.hrtime.bigint() - inicio) / 1e6,
        },
        'request',
      );
    });
  });

  contextoDeRequest.run({ reqId: req.id }, next);
}
