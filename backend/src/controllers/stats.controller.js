import { logger } from '../lib/logger.js';
import * as statsService from '../services/stats.service.js';
import { AppError } from '../utils/AppError.js';

export async function getStats(req, res, next) {
  try {
    const stats = await statsService.getStats();
    return res.json(stats);
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    logger.error({ err: error }, 'Error obteniendo estadísticas');
    return next(
      new AppError('Error al obtener estadísticas', 500, 'STATS_FETCH_ERROR'),
    );
  }
}
