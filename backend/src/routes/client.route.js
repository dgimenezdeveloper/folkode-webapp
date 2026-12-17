import { Router } from 'express';
import * as controller from '../controllers/client.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validate.js';
import { projectIdParamSchema } from '../validations/project.validation.js';

const admin = [authMiddleware, requireRole('ADMIN')];
const validarId = validate(projectIdParamSchema, (req) => req.params);
const router = Router();

router.get('/', admin, controller.list);
router.get('/:id', admin, validarId, controller.getById);
router.post('/', admin, controller.create);
router.put('/:id', admin, validarId, controller.update);
router.delete('/:id', admin, validarId, controller.remove);

export default router;
