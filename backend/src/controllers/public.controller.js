import { logger } from '../lib/logger.js';
import * as publicService from '../services/public.service.js';
import { AppError } from '../utils/AppError.js';
import { loResuelveErrorHandler } from '../utils/erroresConocidos.js';

export async function listProjects(req, res, next) {
  try {
    const projects = await publicService.listProjects(req.validated);
    return res.json(projects);
  } catch (error) {
    if (loResuelveErrorHandler(error)) return next(error);
    logger.error({ err: error }, 'Error al listar proyectos públicos');
    return next(
      new AppError('Error al obtener proyectos', 500, 'PUBLIC_PROJECTS_ERROR'),
    );
  }
}

export async function getProjectBySlug(req, res, next) {
  try {
    const project = await publicService.getProjectBySlug(req.validated.slug);
    return res.json(project);
  } catch (error) {
    if (loResuelveErrorHandler(error)) return next(error);
    logger.error(
      { err: error },
      'Error al obtener detalle del proyecto público',
    );
    return next(
      new AppError(
        'Error al obtener el proyecto',
        500,
        'PUBLIC_PROJECT_GET_ERROR',
      ),
    );
  }
}

export async function listTestimonials(req, res, next) {
  try {
    const testimonials = await publicService.listTestimonials(req.validated);
    return res.json(testimonials);
  } catch (error) {
    if (loResuelveErrorHandler(error)) return next(error);
    logger.error({ err: error }, 'Error al listar testimonios públicos');
    return next(
      new AppError(
        'Error al obtener testimonios',
        500,
        'PUBLIC_TESTIMONIALS_ERROR',
      ),
    );
  }
}

export async function listTeam(req, res, next) {
  try {
    const team = await publicService.listTeam();
    return res.json(team);
  } catch (error) {
    if (loResuelveErrorHandler(error)) return next(error);
    logger.error({ err: error }, 'Error al listar equipo público');
    return next(
      new AppError('Error al obtener el equipo', 500, 'PUBLIC_TEAM_ERROR'),
    );
  }
}
