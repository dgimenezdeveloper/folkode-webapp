// Controlador común de testimonios y equipo (#228): listar, ver, crear y editar. No se borran: se desactivan.
import { logger } from '../lib/logger.js';
import { AppError } from '../utils/AppError.js';
import { loResuelveErrorHandler } from '../utils/erroresConocidos.js';

export function crearControlador(service, { codigo, recurso }) {
  const noEncontrado = () => new AppError(`No se encontró ${recurso}`, 404, `${codigo}_NOT_FOUND`);

  const accion = (operacion, verbo, estado = 200) => async (req, res, next) => {
    try {
      const resultado = await operacion(req);
      if (!resultado) throw noEncontrado();
      return res.status(estado).json(resultado);
    } catch (error) {
      if (loResuelveErrorHandler(error)) return next(error);
      const mensaje = `Error al ${verbo} ${recurso}`;
      logger.error({ err: error }, mensaje);
      return next(new AppError(mensaje, 500, `${codigo}_ERROR`));
    }
  };

  return {
    list: accion(() => service.list(), 'listar'),
    getById: accion((req) => service.getById(req.validated.id), 'obtener'),
    create: accion((req) => service.create(req.validated), 'crear', 201),
    update: accion((req) => {
      const { id, ...data } = req.validated;
      return service.update(id, data);
    }, 'actualizar'),
    options: accion(() => service.options(), 'obtener las opciones de'),
  };
}
