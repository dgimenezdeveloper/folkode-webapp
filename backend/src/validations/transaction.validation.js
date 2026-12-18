import { z } from 'zod';

export const allowedTransactionTypes = ['INCOME', 'EXPENSE'];

// Preprocesa strings: recorta espacios y convierte cadenas vacías en null [RV284-M3]
const preprocessEmpty = (val) => {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
};

export const transactionIdParamSchema = z.object({
  id: z.string().trim().min(1, 'El id es requerido'),
});

export const transactionsQuerySchema = z.object({
  clientId: z.string().trim().optional(),
  projectId: z.string().trim().optional(),
});

// Rechaza booleanos, arreglos y null antes de convertir numéricamente [RV284-M1]
const strictPositiveNumber = z.preprocess(
  (val) => {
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
    .positive('amount debe ser mayor a 0'),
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
  category: z.preprocess(preprocessEmpty, z.string().nullable().optional()),
  projectId: z.preprocess(preprocessEmpty, z.string().nullable().optional()),
  clientId: z.preprocess(preprocessEmpty, z.string().nullable().optional()),
});

export const transactionUpdateSchema = transactionCreateSchema;
