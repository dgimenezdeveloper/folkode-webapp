// Regla de #310: paga el cliente del proyecto.
import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { prisma } from '../src/lib/prisma.js';
import * as service from '../src/services/transaction.service.js';
import * as projectService from '../src/services/project.service.js';

const stub = (model, impl) =>
  Object.defineProperty(prisma, model, { value: impl, configurable: true });

const base = { type: 'INCOME', amount: 100, description: 'Pago' };
let transaction;
let project;

beforeEach(() => {
  transaction = {
    create: jest.fn(async ({ data }) => data),
    update: jest.fn(async ({ data }) => data),
    findUnique: jest.fn(),
  };
  project = {
    findUnique: jest.fn(async ({ where }) => ({ clientId: where.id === 'sin-cliente' ? null : 'cliente-a' })),
    findMany: jest.fn(async () => []),
  };
  stub('transaction', transaction);
  stub('project', project);
});

const rechazo = {
  status: 400,
  code: 'CLIENT_PROJECT_MISMATCH',
  details: [{ field: 'clientId', message: 'El cliente no coincide con el del proyecto' }],
};

describe('cliente de una transacción al crearla', () => {
  it('toma el del proyecto si no viene', async () => {
    expect((await service.create({ ...base, projectId: 'p1' })).clientId).toBe('cliente-a');
  });

  it('acepta el mismo cliente del proyecto', async () => {
    expect((await service.create({ ...base, projectId: 'p1', clientId: 'cliente-a' })).clientId).toBe('cliente-a');
  });

  it('rechaza otro cliente', async () => {
    await expect(service.create({ ...base, projectId: 'p1', clientId: 'cliente-b' })).rejects.toMatchObject(rechazo);
    expect(transaction.create).not.toHaveBeenCalled();
  });

  it('permite cualquiera si el proyecto no tiene cliente o no hay proyecto', async () => {
    expect((await service.create({ ...base, projectId: 'sin-cliente', clientId: 'cliente-b' })).clientId).toBe('cliente-b');
    expect((await service.create({ ...base, clientId: 'cliente-b' })).clientId).toBe('cliente-b');
  });
});

describe('cliente de una transacción al editarla', () => {
  const cruzada = { id: 't1', projectId: 'p1', clientId: 'cliente-b' };
  beforeEach(() => transaction.findUnique.mockResolvedValue(cruzada));

  it('deja corregir otros datos de una ya cruzada', async () => {
    const data = await service.update('t1', { ...base, projectId: 'p1', clientId: 'cliente-b' });
    expect(data.clientId).toBe('cliente-b');
    expect(project.findUnique).not.toHaveBeenCalled();
  });

  it('valida si cambia el cliente', async () => {
    await expect(service.update('t1', { ...base, projectId: 'p1', clientId: 'cliente-c' })).rejects.toMatchObject(rechazo);
    expect(transaction.update).not.toHaveBeenCalled();
  });

  it('valida si cambia el proyecto', async () => {
    await expect(service.update('t1', { ...base, projectId: 'p2', clientId: 'cliente-b' })).rejects.toMatchObject(rechazo);
  });
});

it('las opciones de proyecto incluyen su cliente', async () => {
  await projectService.listOptions();
  expect(project.findMany.mock.calls[0][0].select).toEqual({ id: true, title: true, clientId: true });
});
