import { logger } from '../lib/logger.js';
import * as transactionService from '../services/transaction.service.js';
import { AppError } from '../utils/AppError.js';
import { loResuelveErrorHandler } from '../utils/erroresConocidos.js';

const NO_ENCONTRADA = [
  'Transacción no encontrada',
  404,
  'TRANSACTION_NOT_FOUND',
];

// Deja pasar los AppError y los códigos de Prisma que errorHandler.js traduce.
// P2003 (FK) en transacciones responde 400 INVALID_REFERENCE (referencia inválida).
function fallar(next, error, mensaje, code) {
  if (error instanceof AppError) return next(error);
  if (error?.code === 'P2003') {
    return next(
      new AppError(
        'clientId o projectId inexistente',
        400,
        'INVALID_REFERENCE',
      ),
    );
  }
  if (loResuelveErrorHandler(error)) return next(error);
  logger.error({ err: error }, mensaje);
  return next(new AppError(mensaje, 500, code));
}

export async function list(req, res, next) {
  try {
    const transactions = await transactionService.list(req.validated ?? {});
    return res.json(transactions);
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al obtener transacciones',
      'TRANSACTION_LIST_ERROR',
    );
  }
}

export async function getById(req, res, next) {
  try {
    const transaction = await transactionService.getById(req.validated.id);
    if (!transaction) throw new AppError(...NO_ENCONTRADA);
    return res.json(transaction);
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al obtener la transacción',
      'TRANSACTION_GET_ERROR',
    );
  }
}

export async function create(req, res, next) {
  try {
    const { id: _unusedId, ...data } = req.validated;
    const created = await transactionService.create(data);
    return res.status(201).json(created);
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al crear la transacción',
      'TRANSACTION_CREATE_ERROR',
    );
  }
}

export async function update(req, res, next) {
  try {
    const { id, ...data } = req.validated;
    const updated = await transactionService.update(id, data);
    if (!updated) throw new AppError(...NO_ENCONTRADA);
    return res.json(updated);
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al actualizar la transacción',
      'TRANSACTION_UPDATE_ERROR',
    );
  }
}

export async function remove(req, res, next) {
  try {
    const deleted = await transactionService.remove(req.validated.id);
    if (!deleted) throw new AppError(...NO_ENCONTRADA);
    return res.status(204).send();
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al eliminar la transacción',
      'TRANSACTION_DELETE_ERROR',
    );
  }
}

const fechaDeHoyEnArgentina = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());

export async function getReports(req, res, next) {
  try {
    const { from, to, format = 'json' } = req.validated ?? {};
    const reportData = await transactionService.getReports({ from, to });

    if (format === 'csv') {
      const csv = transactionService.generateReportsCsv(reportData);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="reporte-finanzas-${fechaDeHoyEnArgentina()}.csv"`,
      );
      return res.status(200).send(csv);
    }

    return res.json(reportData);
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al generar reportes de finanzas',
      'TRANSACTION_REPORTS_ERROR',
    );
  }
}
