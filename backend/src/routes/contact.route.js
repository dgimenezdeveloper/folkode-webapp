import { Router } from 'express';
import * as controller from '../controllers/contact.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { limiteDeContacto } from '../middlewares/rateLimit.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validate.js';
import {
  contactCreateSchema,
  contactIdParamSchema,
  contactQuerySchema,
  contactStatusSchema,
} from '../validations/contact.validation.js';

const router = Router();
const admin = [authMiddleware, requireRole('ADMIN')];
const validarId = validate(contactIdParamSchema, (req) => req.params);

// Público: lo usa el formulario de contacto del sitio.
router.post('/', limiteDeContacto, validate(contactCreateSchema, (req) => req.body), controller.create);

// Privado: la gestión de los mensajes desde el panel.
router.get('/', admin, validate(contactQuerySchema, (req) => req.query), controller.list);
router.get('/:id', admin, validarId, controller.getById);
router.patch('/:id', admin, validarId, validate(contactStatusSchema, (req) => req.body), controller.updateStatus);

export default router;
