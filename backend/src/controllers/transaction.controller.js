import * as transactionService from '../services/transaction.service.js';
import { AppError } from '../utils/AppError.js';

export async function list(req, res, next) {
  try {
    const clientId = req.query.clientId
      ? String(req.query.clientId)
      : undefined;
    const projectId = req.query.projectId
      ? String(req.query.projectId)
      : undefined;

    const transactions = await transactionService.list({ clientId, projectId });
    return res.json(transactions);
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    console.error('Error al obtener transacciones:', error);
    return next(
      new AppError(
        'Error al obtener transacciones',
        500,
        'TRANSACTION_FETCH_ERROR',
      ),
    );
  }
}

export async function getById(req, res, next) {
  try {
    const transaction = await transactionService.getById(req.params.id);
    if (!transaction) {
      return next(
        new AppError('Transacción no encontrada', 404, 'TRANSACTION_NOT_FOUND'),
      );
    }
    return res.json(transaction);
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    console.error('Error al obtener transacción:', error);
    return next(
      new AppError(
        'Error al obtener la transacción',
        500,
        'TRANSACTION_GET_ERROR',
      ),
    );
  }
}

export async function create(req, res, next) {
  try {
    const { type, amount, description } = req.body || {};
    if (!type || amount === undefined || !description) {
      return next(
        new AppError(
          'Campos requeridos: type, amount, description',
          400,
          'VALIDATION_ERROR',
        ),
      );
    }

    const created = await transactionService.create(req.body);
    return res.status(201).json(created);
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    console.error('Error al crear transacción:', error);
    return next(
      new AppError(
        'Error al crear la transacción',
        500,
        'TRANSACTION_CREATE_ERROR',
      ),
    );
  }
}

export async function update(req, res, next) {
  try {
    const { type, amount, description } = req.body || {};
    if (!type || amount === undefined || !description) {
      return next(
        new AppError(
          'Campos requeridos: type, amount, description',
          400,
          'VALIDATION_ERROR',
        ),
      );
    }

    const updated = await transactionService.update(req.params.id, req.body);
    if (!updated) {
      return next(
        new AppError('Transacción no encontrada', 404, 'TRANSACTION_NOT_FOUND'),
      );
    }
    return res.json(updated);
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    console.error('Error al actualizar transacción:', error);
    return next(
      new AppError(
        'Error al actualizar la transacción',
        500,
        'TRANSACTION_UPDATE_ERROR',
      ),
    );
  }
}

export async function remove(req, res, next) {
  try {
    const deleted = await transactionService.remove(req.params.id);
    if (!deleted) {
      return next(
        new AppError('Transacción no encontrada', 404, 'TRANSACTION_NOT_FOUND'),
      );
    }
    return res.status(204).send();
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    console.error('Error al eliminar transacción:', error);
    return next(
      new AppError(
        'Error al eliminar la transacción',
        500,
        'TRANSACTION_DELETE_ERROR',
      ),
    );
  }
}
