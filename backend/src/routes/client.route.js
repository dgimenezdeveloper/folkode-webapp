import { Router } from 'express';
import * as controller from '../controllers/client.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validate.js';
import {
  clientIdParamSchema,
  clientCreateSchema,
  clientUpdateSchema,
  clientsQuerySchema,
} from '../validations/client.validation.js';

const admin = [authMiddleware, requireRole('ADMIN')];
const validarId = validate(clientIdParamSchema, (req) => req.params);
const router = Router();

router.get(
  '/',
  admin,
  validate(clientsQuerySchema, (req) => req.query),
  controller.list,
);
router.get('/:id', admin, validarId, controller.getById);
router.post(
  '/',
  admin,
  validate(clientCreateSchema, (req) => req.body),
  controller.create,
);
router.put(
  '/:id',
  admin,
  validarId,
  validate(clientUpdateSchema, (req) => req.body),
  controller.update,
);
router.delete('/:id', admin, validarId, controller.remove);

export default router;
