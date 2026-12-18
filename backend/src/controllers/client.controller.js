import * as clientService from '../services/client.service.js';
import { AppError } from '../utils/AppError.js';

export async function list(req, res, next) {
  try {
    const search = req.query.search ? String(req.query.search) : undefined;
    const clients = await clientService.list(search);
    return res.json(clients);
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    console.error('Error al obtener clientes:', error);
    return next(
      new AppError('Error al obtener clientes', 500, 'CLIENT_FETCH_ERROR'),
    );
  }
}

export async function getById(req, res, next) {
  try {
    const client = await clientService.getById(req.params.id);
    if (!client) {
      return next(
        new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND'),
      );
    }
    return res.json(client);
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    console.error('Error al obtener cliente:', error);
    return next(
      new AppError('Error al obtener el cliente', 500, 'CLIENT_GET_ERROR'),
    );
  }
}

export async function create(req, res, next) {
  try {
    const { name, email, phone, company, website, avatar, notes } =
      req.body || {};

    if (!name) {
      return next(
        new AppError('El nombre es requerido', 400, 'VALIDATION_ERROR'),
      );
    }

    const client = await clientService.create({
      name,
      email,
      phone,
      company,
      website,
      avatar,
      notes,
    });

    return res.status(201).json(client);
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    console.error('Error al crear cliente:', error);
    return next(
      new AppError('Error al crear el cliente', 500, 'CLIENT_CREATE_ERROR'),
    );
  }
}

export async function update(req, res, next) {
  try {
    const { name, email, phone, company, website, avatar, notes } =
      req.body || {};

    if (!name) {
      return next(
        new AppError('El nombre es requerido', 400, 'VALIDATION_ERROR'),
      );
    }

    const updated = await clientService.update(req.params.id, {
      name,
      email,
      phone,
      company,
      website,
      avatar,
      notes,
    });

    if (!updated) {
      return next(
        new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND'),
      );
    }

    return res.json(updated);
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    console.error('Error al actualizar cliente:', error);
    return next(
      new AppError(
        'Error al actualizar el cliente',
        500,
        'CLIENT_UPDATE_ERROR',
      ),
    );
  }
}

export async function remove(req, res, next) {
  try {
    const deleted = await clientService.remove(req.params.id);
    if (!deleted) {
      return next(
        new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND'),
      );
    }
    return res.status(204).send();
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    console.error('Error al eliminar cliente:', error);
    return next(
      new AppError('Error al eliminar el cliente', 500, 'CLIENT_DELETE_ERROR'),
    );
  }
}
