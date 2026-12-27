import {
  jest,
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from '@jest/globals';
import { errorHandler } from '../src/middlewares/errorHandler.js';
import { AppError } from '../src/utils/AppError.js';

describe('Middleware errorHandler (#215)', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = { method: 'GET' };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  afterEach(() => {
    process.env.NODE_ENV = 'test';
  });

  it('formatea correctamente un AppError personalizado', () => {
    const err = new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Cliente no encontrado',
      code: 'CLIENT_NOT_FOUND',
      status: 404,
    });
  });

  it('mapea Prisma P2025 a 404 NOT_FOUND', () => {
    const prismaErr = new Error('Record to update not found.');
    prismaErr.code = 'P2025';

    errorHandler(prismaErr, req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Recurso no encontrado',
      code: 'NOT_FOUND',
      status: 404,
    });
  });

  it('mapea Prisma P2002 a 409 CONFLICT', () => {
    const prismaErr = new Error('Unique constraint failed');
    prismaErr.code = 'P2002';

    errorHandler(prismaErr, req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: 'El registro ya existe',
      code: 'CONFLICT',
      status: 409,
    });
  });

  it('mapea Prisma P2003 en un DELETE a 409 CONFLICT con mensaje de registros asociados', () => {
    req.method = 'DELETE';
    const prismaErr = new Error('Foreign key constraint failed');
    prismaErr.code = 'P2003';

    errorHandler(prismaErr, req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: 'No se puede eliminar porque tiene registros asociados',
      code: 'CONFLICT',
      status: 409,
    });
  });

  it('mapea Prisma P2003 en un POST a 409 CONFLICT sin hablar de eliminar [QA-I4]', () => {
    req.method = 'POST';
    const prismaErr = new Error('Foreign key constraint failed');
    prismaErr.code = 'P2003';

    errorHandler(prismaErr, req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Hace referencia a un registro asociado que no existe',
      code: 'CONFLICT',
      status: 409,
    });
  });

  it('mapea un JSON malformado a 400 INVALID_JSON [QA-M1]', () => {
    const parseErr = new SyntaxError('Unexpected end of JSON input');
    parseErr.status = 400;
    parseErr.type = 'entity.parse.failed';

    errorHandler(parseErr, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: 'El cuerpo de la petición no es un JSON válido',
      code: 'INVALID_JSON',
      status: 400,
    });
  });

  it('en producción enmascara mensajes y detalles de errores 500 no controlados', () => {
    process.env.NODE_ENV = 'production';

    const errorInterno = new Error(
      'postgres password leak or internal query fail',
    );
    errorInterno.details = [{ secret: 'db-credentials' }];

    errorHandler(errorInterno, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Error interno del servidor',
      code: 'INTERNAL_ERROR',
      status: 500,
    });
  });

  it('en producción enmascara el code interno de un error no controlado [QA-I1]', () => {
    process.env.NODE_ENV = 'production';

    const errorDeRed = new Error('connect ECONNREFUSED 127.0.0.1:5432');
    errorDeRed.code = 'ECONNREFUSED';
    errorDeRed.stack =
      'Error: connect ECONNREFUSED\n    at /app/secreto.js:1:1';

    errorHandler(errorDeRed, req, res, next);

    // toHaveBeenCalledWith compara el objeto completo: también garantiza que no sale el stack
    expect(res.json).toHaveBeenCalledWith({
      error: 'Error interno del servidor',
      code: 'INTERNAL_ERROR',
      status: 500,
    });
  });

  it('en producción conserva el code de un AppError 500 propio [QA-I1]', () => {
    process.env.NODE_ENV = 'production';

    const err = new AppError('detalle interno', 500, 'PROJECT_CREATE_ERROR', [
      { campo: 'x' },
    ]);

    errorHandler(err, req, res, next);

    expect(res.json).toHaveBeenCalledWith({
      error: 'Error interno del servidor',
      code: 'PROJECT_CREATE_ERROR',
      status: 500,
    });
  });
});

describe('errores ajenos a la API (#215)', () => {
  let res;

  beforeEach(() => {
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  afterEach(() => {
    process.env.NODE_ENV = 'test';
  });

  const responder = (err) => {
    errorHandler(err, { method: 'GET' }, res, jest.fn());
    return res.json.mock.calls[0][0];
  };

  it('en producción enmascara cualquier 5xx que no sea un AppError', () => {
    process.env.NODE_ENV = 'production';
    const err = Object.assign(new Error('upstream db:5432 caído'), { status: 502, code: 'EPIPE' });

    expect(responder(err)).toEqual({ error: 'Error interno del servidor', code: 'INTERNAL_ERROR', status: 502 });
  });

  it('en producción conserva el mensaje de un AppError 503 propio', () => {
    process.env.NODE_ENV = 'production';

    expect(responder(new AppError('Base de datos no disponible', 503, 'DB_UNAVAILABLE'))).toMatchObject({
      error: 'Base de datos no disponible',
      code: 'DB_UNAVAILABLE',
    });
  });

  it('un cuerpo demasiado grande responde 413 PAYLOAD_TOO_LARGE en español', () => {
    const err = Object.assign(new Error('request entity too large'), { status: 413, type: 'entity.too.large' });

    expect(responder(err)).toEqual({
      error: 'El cuerpo de la petición es demasiado grande',
      code: 'PAYLOAD_TOO_LARGE',
      status: 413,
    });
  });

  it('otro error 4xx de Express responde BAD_REQUEST sin su mensaje en inglés', () => {
    const err = Object.assign(new URIError("Failed to decode param '%E0'"), { status: 400 });

    expect(responder(err)).toEqual({ error: 'Petición inválida', code: 'BAD_REQUEST', status: 400 });
  });
});
