import { Router } from 'express';
import * as controller from '../controllers/project.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validate.js';
import {
  projectIdParamSchema,
  projectsQuerySchema,
  projectCreateSchema,
  projectUpdateSchema,
} from '../validations/project.validation.js';

const router = Router();
const admin = [authMiddleware, requireRole('ADMIN')];
const validarId = validate(projectIdParamSchema, (req) => req.params);

router.get(
  '/',
  admin,
  validate(projectsQuerySchema, (req) => req.query),
  controller.list,
);

router.post(
  '/',
  admin,
  validate(projectCreateSchema, (req) => req.body),
  controller.create,
);

router.get('/options', admin, controller.listOptions);

router.get('/:id', admin, validarId, controller.getById);

router.put(
  '/:id',
  admin,
  validarId,
  validate(projectUpdateSchema, (req) => req.body),
  controller.update,
);

router.delete('/:id', admin, validarId, controller.remove);

export default router;
