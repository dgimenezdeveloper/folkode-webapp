import { z } from 'zod';

export const allowedTransactionTypes = ['INCOME', 'EXPENSE'];

const emptyToNull = z.literal('').transform(() => null);

export const transactionIdParamSchema = z.object({
  id: z.string().trim().min(1, 'El id es requerido'),
});

export const transactionCreateSchema = z.object({
  type: z.enum(allowedTransactionTypes, {
    errorMap: () => ({ message: 'type inválido (debe ser INCOME o EXPENSE)' }),
  }),
  amount: z.coerce
    .number({
      required_error: 'amount es requerido',
      invalid_type_error: 'amount debe ser un número',
    })
    .finite('amount debe ser un número válido')
    .positive('amount debe ser mayor a 0'),
  description: z
    .string({ required_error: 'description es requerida' })
    .trim()
    .min(1, 'description es requerida'),
  date: z.coerce
    .date({ invalid_type_error: 'date inválida' })
    .optional()
    .nullable(),
  category: z.string().trim().optional().nullable().or(emptyToNull),
  projectId: z.string().trim().optional().nullable().or(emptyToNull),
  clientId: z.string().trim().optional().nullable().or(emptyToNull),
});

export const transactionUpdateSchema = transactionCreateSchema;
