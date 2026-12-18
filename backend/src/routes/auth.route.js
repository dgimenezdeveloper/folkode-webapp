import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { validate } from '../middlewares/validate.js';
import { loginSchema } from '../validations/auth.validation.js';

const router = Router();

router.post(
  '/login',
  validate(loginSchema, (req) => req.body),
  controller.login,
);

export default router;
