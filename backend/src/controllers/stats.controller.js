import { logger } from '../lib/logger.js';
import * as statsService from '../services/stats.service.js';

export async function getStats(req, res) {
  try {
    const stats = await statsService.getStats();
    return res.json(stats);
  } catch (error) {
    logger.error({ err: error }, 'Error obteniendo estadísticas');
    return res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
}
