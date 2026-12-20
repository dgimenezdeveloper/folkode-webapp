import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { requireRole } from '../src/middlewares/roleMiddleware.js';
import { AppError } from '../src/utils/AppError.js';

describe('Middleware requireRole (#212)', () => {
  let next;

  beforeEach(() => {
    next = jest.fn();
  });

  it('retorna 401 UNAUTHORIZED si no hay req.user', () => {
    const middleware = requireRole('ADMIN');
    const req = {};
    const res = {};

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const error = next.mock.calls[0][0];
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      message: 'No autenticado',
      status: 401,
      code: 'UNAUTHORIZED',
    });
  });

  it('retorna 403 FORBIDDEN si el rol no coincide con el único rol permitido', () => {
    const middleware = requireRole('ADMIN');
    const req = { user: { role: 'VIEWER' } };
    const res = {};

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const error = next.mock.calls[0][0];
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      message: 'No tiene permisos',
      status: 403,
      code: 'FORBIDDEN',
    });
  });

  it('permite el paso si el rol coincide exactamente con el único permitido', () => {
    const middleware = requireRole('ADMIN');
    const req = { user: { role: 'ADMIN' } };
    const res = {};

    middleware(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  it('soporta múltiples roles y permite el paso a ADMIN y a EDITOR (#212, #222)', () => {
    const middleware = requireRole('ADMIN', 'EDITOR');
    const res = {};

    const reqAdmin = { user: { role: 'ADMIN' } };
    middleware(reqAdmin, res, next);
    expect(next).toHaveBeenLastCalledWith();

    const reqEditor = { user: { role: 'EDITOR' } };
    middleware(reqEditor, res, next);
    expect(next).toHaveBeenLastCalledWith();

    const nextForbidden = jest.fn();
    const reqViewer = { user: { role: 'VIEWER' } };
    middleware(reqViewer, res, nextForbidden);
    expect(nextForbidden.mock.calls[0][0]).toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });
  });

  it('soporta arreglo de roles pasados como lista', () => {
    const middleware = requireRole(['ADMIN', 'EDITOR']);
    const req = { user: { role: 'EDITOR' } };
    middleware(req, {}, next);
    expect(next).toHaveBeenCalledWith();
  });
});
