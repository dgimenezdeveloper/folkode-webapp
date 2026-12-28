import { z } from 'zod';
import { preprocessEmpty, texto } from './comun.js';

export const allowedTransactionTypes = ['INCOME', 'EXPENSE'];

export const transactionIdParamSchema = z.object({
  id: z.string().trim().min(1, 'El id es requerido'),
});

const opcionalVacio = (schema) =>
  z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    schema.optional(),
  );

// Solo AAAA-MM-DD y de un día que exista: Date aceptaría «1» o correría el 31 de febrero a marzo.
const fechaDeFiltro = (campo) =>
  z.iso
    .date({ error: `${campo} debe ser una fecha válida` })
    .transform((fecha) => new Date(fecha));

export const transactionsQuerySchema = z.object({
  clientId: opcionalVacio(texto('clientId').trim()),
  projectId: opcionalVacio(texto('projectId').trim()),
  type: opcionalVacio(
    z.enum(allowedTransactionTypes, {
      error: 'type inválido (debe ser INCOME o EXPENSE)',
    }),
  ),
  search: opcionalVacio(texto('search').trim()),
  from: opcionalVacio(fechaDeFiltro('from')),
  to: opcionalVacio(fechaDeFiltro('to')),
  page: opcionalVacio(
    z.coerce
      .number({ error: 'page debe ser número' })
      .int('page debe ser un número entero positivo')
      .positive('page debe ser un número entero positivo'),
  ),
  limit: opcionalVacio(
    z.coerce
      .number({ error: 'limit debe ser número' })
      .int('limit debe ser un número entero positivo')
      .positive('limit debe ser un número entero positivo')
      .max(100, 'limit no puede superar 100'),
  ),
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

export const transactionReportsQuerySchema = z.object({
  from: opcionalVacio(fechaDeFiltro('from')),
  to: opcionalVacio(fechaDeFiltro('to')),
  format: opcionalVacio(
    z.enum(['json', 'csv'], {
      error: 'format inválido (debe ser json o csv)',
    }),
  ),
});

export const transactionUpdateSchema = transactionCreateSchema;
