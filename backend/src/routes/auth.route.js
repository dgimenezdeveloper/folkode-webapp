import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { validate } from '../middlewares/validate.js';
import { loginSchema } from '../validations/auth.validation.js';
import { limiteDeLogin } from '../middlewares/rateLimit.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();

router.post(
  '/login',
  validate(loginSchema, (req) => req.body),
  limiteDeLogin,
  controller.login,
);

router.post('/cerrar-sesiones', authMiddleware, requireRole('ADMIN', 'EDITOR'), controller.cerrarSesiones);

export default router;
