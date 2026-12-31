import { Router } from 'express';
import * as controller from '../controllers/user.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validate.js';
import { limiteDeCambioPassword } from '../middlewares/rateLimit.js';
import {
  userIdParamSchema,
  userCreateSchema,
  userUpdateSchema,
  cambiarPasswordSchema,
} from '../validations/user.validation.js';

const router = Router();
const soloAdmin = [authMiddleware, requireRole('ADMIN')];
const validarId = validate(userIdParamSchema, (req) => req.params);

// Cambio de contraseña de la cuenta activa (cualquier usuario autenticado)
router.post(
  '/cambiar-password',
  authMiddleware,
  limiteDeCambioPassword,
  validate(cambiarPasswordSchema, (req) => req.body),
  controller.cambiarPassword,
);

// Gestión de usuarios (solo ADMIN)
router.get('/', soloAdmin, controller.list);
router.get('/:id', soloAdmin, validarId, controller.getById);
router.post(
  '/',
  soloAdmin,
  validate(userCreateSchema, (req) => req.body),
  controller.create,
);
router.put(
  '/:id',
  soloAdmin,
  validarId,
  validate(userUpdateSchema, (req) => req.body),
  controller.update,
);

export default router;