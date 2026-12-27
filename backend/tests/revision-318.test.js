// Hallazgos de la revisión del PR #318 (#229).
import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { prisma } from '../src/lib/prisma.js';
import * as transactionService from '../src/services/transaction.service.js';
import { transactionsQuerySchema } from '../src/validations/transaction.validation.js';

let transaction;
beforeEach(() => {
  transaction = { findMany: jest.fn(async () => []), count: jest.fn(async () => 0) };
  Object.defineProperty(prisma, 'transaction', { value: transaction, configurable: true });
});

describe('filtros de transacciones', () => {
  it('[RV318-M1] busca %, _ y \\ como texto y no como comodines', async () => {
    await transactionService.list({ search: '50%_\\' });

    expect(transaction.findMany.mock.calls[0][0].where.OR[0].description.contains).toBe('50\\%\\_\\\\');
  });

  it.each(['2026-02-31', '1', '2026-13-01', 'ayer'])('[RV318-M2] rechaza la fecha %s', (fecha) => {
    for (const campo of ['from', 'to']) {
      const resultado = transactionsQuerySchema.safeParse({ [campo]: fecha });
      expect(resultado.error?.issues[0].message).toBe(`${campo} debe ser una fecha válida`);
    }
  });

  it('[RV318-M2] to incluye el día completo', async () => {
    await transactionService.list(transactionsQuerySchema.parse({ to: '2026-03-15' }));

    expect(transaction.findMany.mock.calls[0][0].where.date.lte).toEqual(new Date('2026-03-15T23:59:59.999Z'));
  });

  it('[RV318-M3] la paginación desempata por id las fechas repetidas', async () => {
    await transactionService.list({ page: 1 });

    expect(transaction.findMany.mock.calls[0][0].orderBy).toEqual([{ date: 'desc' }, { id: 'desc' }]);
  });
});
