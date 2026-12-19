import { Router } from 'express';
import * as controller from '../controllers/contact.controller.js';
import { limiteDeContacto } from '../middlewares/rateLimit.js';
import { validate } from '../middlewares/validate.js';
import { contactCreateSchema } from '../validations/contact.validation.js';

const router = Router();

// Público: lo usa el formulario de contacto del sitio.
router.post('/', limiteDeContacto, validate(contactCreateSchema, (req) => req.body), controller.create);

export default router;
