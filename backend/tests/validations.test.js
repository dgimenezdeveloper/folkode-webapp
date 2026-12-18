import { describe, it, expect } from '@jest/globals';
import { loginSchema } from '../src/validations/auth.validation.js';
import {
  clientIdParamSchema,
  clientCreateSchema,
  clientUpdateSchema,
} from '../src/validations/client.validation.js';
import {
  transactionIdParamSchema,
  transactionCreateSchema,
  transactionUpdateSchema,
  allowedTransactionTypes,
} from '../src/validations/transaction.validation.js';

describe('Validaciones de Auth (auth.validation.js)', () => {
  it('falla si email no es string (evita HTTP 500 en login)', () => {
    const res = loginSchema.safeParse({ email: { inject: 'obj' }, password: '123' });
    expect(res.success).toBe(false);
    expect(res.error.issues[0].path).toContain('email');
  });

  it('falla si email o password están vacíos o ausentes', () => {
    expect(loginSchema.safeParse({}).success).toBe(false);
    expect(loginSchema.safeParse({ email: '', password: '' }).success).toBe(false);
  });

  it('falla si email tiene formato inválido', () => {
    const res = loginSchema.safeParse({ email: 'no-es-email', password: 'password123' });
    expect(res.success).toBe(false);
    expect(res.error.issues[0].message).toBe('Email inválido');
  });

  it('acepta credenciales con formato válido y recorta espacios', () => {
    const res = loginSchema.safeParse({ email: '  admin@folkode.com.ar  ', password: 'secretPassword' });
    expect(res.success).toBe(true);
    expect(res.data.email).toBe('admin@folkode.com.ar');
  });
});

describe('Validaciones de Clientes (client.validation.js)', () => {
  it('valida el parámetro id', () => {
    expect(clientIdParamSchema.safeParse({ id: '' }).success).toBe(false);
    expect(clientIdParamSchema.safeParse({ id: '  ' }).success).toBe(false);
    expect(clientIdParamSchema.safeParse({ id: 'cl_123' }).success).toBe(true);
  });

  it('falla si el nombre está ausente o solo contiene espacios', () => {
    const res = clientCreateSchema.safeParse({});
    expect(res.success).toBe(false);
    expect(res.error.issues.find((i) => i.path.includes('name')).message).toBe('El nombre es requerido');

    const resTrim = clientCreateSchema.safeParse({ name: '   ' });
    expect(resTrim.success).toBe(false);
  });

  it('transforma strings vacíos opcionales en null y valida URLs/emails', () => {
    const res = clientCreateSchema.safeParse({
      name: 'Cliente Test',
      email: 'contacto@test.com',
      website: 'https://test.com',
      avatar: '',
      notes: null,
    });
    expect(res.success).toBe(true);
    expect(res.data.avatar).toBeNull();
  });

  it('falla si email o website son cadenas inválidas', () => {
    expect(clientCreateSchema.safeParse({ name: 'A', email: 'invalido' }).success).toBe(false);
    expect(clientCreateSchema.safeParse({ name: 'A', website: 'no-url' }).success).toBe(false);
  });

  it('clientUpdateSchema valida los mismos campos para actualización', () => {
    expect(clientUpdateSchema.safeParse({ name: 'Nombre Nuevo' }).success).toBe(true);
    expect(clientUpdateSchema.safeParse({}).success).toBe(false);
  });
});

describe('Validaciones de Transacciones (transaction.validation.js)', () => {
  it('valida el parámetro id', () => {
    expect(transactionIdParamSchema.safeParse({ id: '' }).success).toBe(false);
    expect(transactionIdParamSchema.safeParse({ id: 'tx_123' }).success).toBe(true);
  });

  it('restringe type estrictamente al enum TransactionType', () => {
    expect(allowedTransactionTypes).toEqual(['INCOME', 'EXPENSE']);
    expect(transactionCreateSchema.safeParse({ type: 'OTRO', amount: 10, description: 'd' }).success).toBe(false);
    expect(transactionCreateSchema.safeParse({ type: 'INCOME', amount: 10, description: 'd' }).success).toBe(true);
  });

  it('rechaza amount no numérico, NaN o menor/igual a cero', () => {
    expect(transactionCreateSchema.safeParse({ type: 'INCOME', amount: 'abc', description: 'd' }).success).toBe(false);
    expect(transactionCreateSchema.safeParse({ type: 'INCOME', amount: NaN, description: 'd' }).success).toBe(false);
    expect(transactionCreateSchema.safeParse({ type: 'INCOME', amount: 0, description: 'd' }).success).toBe(false);
    expect(transactionCreateSchema.safeParse({ type: 'INCOME', amount: -50, description: 'd' }).success).toBe(false);
  });

  it('coacciona montos válidos numéricos y strings numéricos positivos', () => {
    const res = transactionCreateSchema.safeParse({ type: 'EXPENSE', amount: '1500.50', description: 'Hosting' });
    expect(res.success).toBe(true);
    expect(res.data.amount).toBe(1500.5);
  });

  it('rechaza date inválida y coacciona fechas ISO válidas a objetos Date', () => {
    const invalida = transactionCreateSchema.safeParse({
      type: 'INCOME',
      amount: 100,
      description: 'd',
      date: 'fecha-totalmente-invalida',
    });
    expect(invalida.success).toBe(false);

    const valida = transactionCreateSchema.safeParse({
      type: 'INCOME',
      amount: 100,
      description: 'd',
      date: '2026-03-29T10:00:00Z',
    });
    expect(valida.success).toBe(true);
    expect(valida.data.date).toBeInstanceOf(Date);
  });
});