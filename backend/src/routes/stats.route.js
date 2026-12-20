import { Router } from 'express';
import * as controller from '../controllers/stats.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();

router.get(
  '/',
  authMiddleware,
  requireRole('ADMIN', 'EDITOR'),
  controller.getStats,
);

export default router;
