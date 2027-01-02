import { Router } from 'express';
import * as controller from '../controllers/passkey.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validate.js';
import { limiteDeClaveAlActivar, limiteDeHuella, limiteDeOpciones } from '../middlewares/rateLimit.js';
import {
  ingresoSchema,
  opcionesDeIngresoSchema,
  opcionesDeRegistroSchema,
  registroSchema,
} from '../validations/passkey.validation.js';

const router = Router();
const cuerpo = (req) => req.body;
const delPanel = [authMiddleware, requireRole('ADMIN', 'EDITOR')];

router.post('/opciones-de-ingreso', limiteDeOpciones, validate(opcionesDeIngresoSchema, cuerpo), controller.opcionesDeIngreso);
router.post('/ingresar', validate(ingresoSchema, cuerpo), limiteDeHuella, controller.ingresar);
router.post('/comprobar', validate(ingresoSchema, cuerpo), limiteDeHuella, controller.comprobar);
router.get('/', delPanel, controller.listar);
router.post('/opciones-de-registro', delPanel, limiteDeClaveAlActivar, validate(opcionesDeRegistroSchema, cuerpo), controller.opcionesDeRegistro);
router.post('/', delPanel, validate(registroSchema, cuerpo), controller.registrar);
router.delete('/:id', delPanel, controller.darDeBaja);

export default router;
