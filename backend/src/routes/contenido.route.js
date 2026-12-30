import { Router } from 'express';
import { crearControlador } from '../controllers/contenido.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validate.js';
import * as testimonialService from '../services/testimonial.service.js';
import * as teamService from '../services/team.service.js';
import {
  contenidoIdParamSchema,
  testimonialCreateSchema,
  testimonialUpdateSchema,
  teamMemberCreateSchema,
  teamMemberUpdateSchema,
} from '../validations/admin-contenido.validation.js';

function crearRutas(service, { createSchema, updateSchema, ...nombres }) {
  const controller = crearControlador(service, nombres);
  const gestion = [authMiddleware, requireRole('ADMIN', 'EDITOR')];
  const validarId = validate(contenidoIdParamSchema, (req) => req.params);
  const router = Router();

  router.get('/', gestion, controller.list);
  if (service.options) router.get('/options', gestion, controller.options);
  router.get('/:id', gestion, validarId, controller.getById);
  router.post('/', gestion, validate(createSchema, (req) => req.body), controller.create);
  router.put('/:id', gestion, validarId, validate(updateSchema, (req) => req.body), controller.update);
  return router;
}

export const testimonialRoutes = crearRutas(testimonialService, {
  createSchema: testimonialCreateSchema,
  updateSchema: testimonialUpdateSchema,
  codigo: 'TESTIMONIAL',
  recurso: 'el testimonio',
});

export const teamRoutes = crearRutas(teamService, {
  createSchema: teamMemberCreateSchema,
  updateSchema: teamMemberUpdateSchema,
  codigo: 'TEAM_MEMBER',
  recurso: 'el miembro del equipo',
});
