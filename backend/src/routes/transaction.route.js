import { Router } from 'express';
import * as controller from '../controllers/transaction.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();
const admin = [authMiddleware, requireRole('ADMIN')];

router.get('/', admin, controller.list);
router.get('/:id', admin, controller.getById);
router.post('/', admin, controller.create);
router.put('/:id', admin, controller.update);
router.delete('/:id', admin, controller.remove);

export default router;
