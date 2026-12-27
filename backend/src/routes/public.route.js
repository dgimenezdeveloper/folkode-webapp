import { Router } from 'express';
import * as controller from '../controllers/public.controller.js';
import { cacheControl } from '../middlewares/cache.js';
import { limiteDePublico } from '../middlewares/rateLimit.js';
import { validate } from '../middlewares/validate.js';
import {
  publicProjectsQuerySchema,
  publicProjectSlugParamSchema,
  publicTestimonialsQuerySchema,
} from '../validations/public.validation.js';

const router = Router();

// Límite de consultas y caché público para la landing.
// La caché va primero para que el 429 del límite salga con `no-store`.
router.use(cacheControl(120));
router.use(limiteDePublico);

router.get(
  '/projects',
  validate(publicProjectsQuerySchema, (req) => req.query),
  controller.listProjects,
);

router.get(
  '/projects/:slug',
  validate(publicProjectSlugParamSchema, (req) => req.params),
  controller.getProjectBySlug,
);

router.get(
  '/testimonials',
  validate(publicTestimonialsQuerySchema, (req) => req.query),
  controller.listTestimonials,
);

router.get('/team', controller.listTeam);

export default router;
