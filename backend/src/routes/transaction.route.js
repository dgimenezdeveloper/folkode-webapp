import { Router } from 'express';
import * as controller from '../controllers/transaction.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validate.js';
import {
  transactionIdParamSchema,
  transactionCreateSchema,
  transactionUpdateSchema,
  transactionsQuerySchema,
  transactionReportsQuerySchema,
} from '../validations/transaction.validation.js';

const router = Router();
const admin = [authMiddleware, requireRole('ADMIN')];
const validarId = validate(transactionIdParamSchema, (req) => req.params);

router.get(
  '/',
  admin,
  validate(transactionsQuerySchema, (req) => req.query),
  controller.list,
);
router.get(
  '/reports',
  admin,
  validate(transactionReportsQuerySchema, (req) => req.query),
  controller.getReports,
);
router.get('/:id', admin, validarId, controller.getById);
router.post(
  '/',
  admin,
  validate(transactionCreateSchema, (req) => req.body),
  controller.create,
);
router.put(
  '/:id',
  admin,
  validarId,
  validate(transactionUpdateSchema, (req) => req.body),
  controller.update,
);
router.delete('/:id', admin, validarId, controller.remove);

export default router;
