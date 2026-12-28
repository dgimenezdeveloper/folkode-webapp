import { logger } from "../lib/logger.js";
import * as projectService from "../services/project.service.js";
import { AppError } from "../utils/AppError.js";
import { loResuelveErrorHandler } from "../utils/erroresConocidos.js";

export async function list(req, res, next) {
  try {
    const { page = 1, limit = 10, ...filtros } = req.validated;

    const result = await projectService.list({
      ...filtros,
      page,
      limit,
      role: req.user?.role,
    });
    return res.json(result);
  } catch (error) {
    if (loResuelveErrorHandler(error)) {
      return next(error);
    }
    logger.error({ err: error }, "Error interno al obtener proyectos");
    return next(
      new AppError(
        "Error interno al obtener proyectos",
        500,
        "PROJECT_FETCH_ERROR",
      ),
    );
  }
}

export async function listOptions(req, res, next) {
  try {
    const options = await projectService.listOptions();
    return res.json(options);
  } catch (error) {
    if (loResuelveErrorHandler(error)) {
      return next(error);
    }
    logger.error({ err: error }, 'Error al obtener opciones de proyectos');
    return next(
      new AppError(
        'Error al obtener opciones de proyectos',
        500,
        'PROJECT_OPTIONS_ERROR',
      ),
    );
  }
}

export async function getById(req, res, next) {
  try {
    const project = await projectService.getById(req.params.id, {
      role: req.user?.role,
    });
    return res.json(project);
  } catch (error) {
    if (loResuelveErrorHandler(error)) {
      return next(error);
    }
    logger.error({ err: error }, "Error al obtener el proyecto");
    return next(
      new AppError("Error al obtener el proyecto", 500, "PROJECT_GET_ERROR"),
    );
  }
}

export async function create(req, res, next) {
  try {
    const created = await projectService.create(req.validated, {
      role: req.user?.role,
    });
    return res.status(201).json(created);
  } catch (error) {
    if (loResuelveErrorHandler(error)) {
      return next(error);
    }
    logger.error({ err: error }, "Error al crear el proyecto");
    return next(
      new AppError("Error al crear el proyecto", 500, "PROJECT_CREATE_ERROR"),
    );
  }
}

export async function update(req, res, next) {
  try {
    const updated = await projectService.update(req.params.id, req.validated, {
      role: req.user?.role,
    });
    return res.json(updated);
  } catch (error) {
    if (loResuelveErrorHandler(error)) {
      return next(error);
    }
    logger.error({ err: error }, "Error al actualizar el proyecto");
    return next(
      new AppError(
        "Error al actualizar el proyecto",
        500,
        "PROJECT_UPDATE_ERROR",
      ),
    );
  }
}

export async function remove(req, res, next) {
  try {
    const id = await projectService.remove(req.params.id);
    return res.json({
      message: "Proyecto eliminado correctamente",
      id,
    });
  } catch (error) {
    if (loResuelveErrorHandler(error)) {
      return next(error);
    }
    logger.error({ err: error }, "Error al eliminar el proyecto");
    return next(
      new AppError(
        "Error al eliminar el proyecto",
        500,
        "PROJECT_DELETE_ERROR",
      ),
    );
  }
}
