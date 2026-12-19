import { z } from 'zod';
import { preprocessEmpty, texto } from './comun.js';

export const allowedTransactionTypes = ['INCOME', 'EXPENSE'];

export const transactionIdParamSchema = z.object({
  id: z.string().trim().min(1, 'El id es requerido'),
});

export const transactionsQuerySchema = z.object({
  clientId: texto('clientId').trim().optional(),
  projectId: texto('projectId').trim().optional(),
});

// Tope de Transaction.amount en la base: Decimal(12,2) (#225).
const MONTO_MAXIMO = 9_999_999_999.99;

// Rechaza booleanos, arreglos y null antes de convertir numéricamente [RV284-M1]
const strictPositiveNumber = z.preprocess(
  (val) => {
    if (val === undefined) return undefined;
    if (typeof val === 'string' && val.trim() === '') return NaN;
    if (typeof val === 'boolean' || Array.isArray(val) || val === null) {
      return NaN;
    }
    return Number(val);
  },
  z
    .number({
      error: (issue) =>
        issue.input === undefined
          ? 'amount es requerido'
          : 'amount debe ser un número válido',
    })
    .finite('amount debe ser un número válido')
    .positive('amount debe ser mayor a 0')
    .max(MONTO_MAXIMO, `amount no puede superar ${MONTO_MAXIMO}`),
);

export const transactionCreateSchema = z.object({
  type: z.enum(allowedTransactionTypes, {
    error: 'type inválido (debe ser INCOME o EXPENSE)',
  }),
  amount: strictPositiveNumber,
  description: z
    .string({ error: 'description es requerida' })
    .trim()
    .min(1, 'description es requerida'),
  date: z.coerce.date({ error: 'date inválida' }).optional().nullable(),
  category: z.preprocess(
    preprocessEmpty,
    texto('category').nullable().optional(),
  ),
  projectId: z.preprocess(
    preprocessEmpty,
    texto('projectId').nullable().optional(),
  ),
  clientId: z.preprocess(
    preprocessEmpty,
    texto('clientId').nullable().optional(),
  ),
});

export const transactionUpdateSchema = transactionCreateSchema;
