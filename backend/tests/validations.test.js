import { describe, it, expect } from '@jest/globals';
import { loginSchema } from '../src/validations/auth.validation.js';
import {
  clientIdParamSchema,
  clientCreateSchema,
  clientUpdateSchema,
  clientsQuerySchema,
} from '../src/validations/client.validation.js';
import {
  transactionIdParamSchema,
  transactionCreateSchema,
  transactionUpdateSchema,
  transactionsQuerySchema,
  allowedTransactionTypes,
} from '../src/validations/transaction.validation.js';

describe('Validaciones de Auth (auth.validation.js)', () => {
  it('falla con mensaje en español si email no es string', () => {
    const res = loginSchema.safeParse({
      email: { inject: 'obj' },
      password: '123',
    });
    expect(res.success).toBe(false);
    expect(res.error.issues[0].message).toBe('Email debe ser texto');
  });

  it('falla con mensajes en español si email o password están vacíos o ausentes', () => {
    const resVacio = loginSchema.safeParse({});
    expect(resVacio.success).toBe(false);
    const msgs = resVacio.error.issues.map((i) => i.message);
    expect(msgs).toContain('Email requerido');
    expect(msgs).toContain('Contraseña requerida');

    const resBlanco = loginSchema.safeParse({ email: '   ', password: '' });
    expect(resBlanco.success).toBe(false);
    expect(resBlanco.error.issues.map((i) => i.message)).toContain(
      'Email requerido',
    );
    expect(resBlanco.error.issues.map((i) => i.message)).toContain(
      'Contraseña requerida',
    );
  });

  it('falla si email tiene formato inválido [RV284-I2]', () => {
    const res = loginSchema.safeParse({
      email: 'no-es-email',
      password: 'password123',
    });
    expect(res.success).toBe(false);
    expect(res.error.issues[0].message).toBe('Email inválido');
  });

  it('acepta credenciales con formato válido y recorta espacios', () => {
    const res = loginSchema.safeParse({
      email: '  admin@folkode.com.ar  ',
      password: 'secretPassword',
    });
    expect(res.success).toBe(true);
    expect(res.data.email).toBe('admin@folkode.com.ar');
  });
});

describe('Validaciones de Clientes (client.validation.js)', () => {
  it('valida y recorta el parámetro id [RV284-I1]', () => {
    expect(clientIdParamSchema.safeParse({ id: '' }).success).toBe(false);
    expect(clientIdParamSchema.safeParse({ id: '   ' }).success).toBe(false);
    const valido = clientIdParamSchema.safeParse({ id: '  cl_123  ' });
    expect(valido.success).toBe(true);
    expect(valido.data.id).toBe('cl_123');
  });

  it.each([
    ['firstName', 'El nombre es requerido'],
    ['lastName', 'El apellido es requerido'],
  ])('falla si %s está ausente o solo contiene espacios', (campo, mensajeEsperado) => {
    for (const valor of [undefined, '   ']) {
      const res = clientCreateSchema.safeParse({ [campo]: valor });
      expect(res.success).toBe(false);
      expect(res.error.issues.find((i) => i.path.includes(campo)).message).toBe(mensajeEsperado);
    }
  });

  it('transforma strings vacíos o con solo espacios en null [RV284-M3]', () => {
    const res = clientCreateSchema.safeParse({
      firstName: 'Cliente',
      lastName: 'Test',
      email: 'contacto@test.com',
      website: 'https://test.com',
      phone: '   ',
      company: '',
      avatar: '   ',
      notes: null,
    });
    expect(res.success).toBe(true);
    expect(res.data.phone).toBeNull();
    expect(res.data.company).toBeNull();
    expect(res.data.avatar).toBeNull();
    expect(res.data.notes).toBeNull();
  });

  it('falla si email o website son cadenas inválidas', () => {
    expect(
      clientCreateSchema.safeParse({ firstName: 'A', lastName: 'B', email: 'invalido' }).success,
    ).toBe(false);
    expect(
      clientCreateSchema.safeParse({ firstName: 'A', lastName: 'B', website: 'no-url' }).success,
    ).toBe(false);
  });

  it('valida query params de búsqueda de clientes [RV284-M2]', () => {
    const res = clientsQuerySchema.safeParse({ search: '  Folkode  ' });
    expect(res.success).toBe(true);
    expect(res.data.search).toBe('Folkode');
  });
});

describe('Validaciones de Transacciones (transaction.validation.js)', () => {
  it('valida y recorta el parámetro id [RV284-I1]', () => {
    expect(transactionIdParamSchema.safeParse({ id: '' }).success).toBe(false);
    expect(transactionIdParamSchema.safeParse({ id: '   ' }).success).toBe(
      false,
    );
    const ok = transactionIdParamSchema.safeParse({ id: '  tx_999  ' });
    expect(ok.success).toBe(true);
    expect(ok.data.id).toBe('tx_999');
  });

  it('restringe type estrictamente al enum TransactionType con mensaje en español [RV284-I2]', () => {
    expect(allowedTransactionTypes).toEqual(['INCOME', 'EXPENSE']);
    const invalido = transactionCreateSchema.safeParse({
      type: 'OTRO',
      amount: 10,
      description: 'd',
    });
    expect(invalido.success).toBe(false);
    expect(invalido.error.issues[0].message).toBe(
      'type inválido (debe ser INCOME o EXPENSE)',
    );
  });

  it('rechaza amount booleano o array evitando coacciones indebidas [RV284-M1]', () => {
    expect(
      transactionCreateSchema.safeParse({
        type: 'INCOME',
        amount: true,
        description: 'd',
      }).success,
    ).toBe(false);
    expect(
      transactionCreateSchema.safeParse({
        type: 'INCOME',
        amount: false,
        description: 'd',
      }).success,
    ).toBe(false);
    expect(
      transactionCreateSchema.safeParse({
        type: 'INCOME',
        amount: [100],
        description: 'd',
      }).success,
    ).toBe(false);
  });

  it('rechaza amount no numérico, NaN o menor/igual a cero con mensajes en español [RV284-I2]', () => {
    const resAbc = transactionCreateSchema.safeParse({
      type: 'INCOME',
      amount: 'abc',
      description: 'd',
    });
    expect(resAbc.success).toBe(false);
    expect(resAbc.error.issues[0].message).toBe(
      'amount debe ser un número válido',
    );

    const resZero = transactionCreateSchema.safeParse({
      type: 'INCOME',
      amount: 0,
      description: 'd',
    });
    expect(resZero.success).toBe(false);
    expect(resZero.error.issues[0].message).toBe('amount debe ser mayor a 0');

    const resNeg = transactionCreateSchema.safeParse({
      type: 'INCOME',
      amount: -50,
      description: 'd',
    });
    expect(resNeg.success).toBe(false);
    expect(resNeg.error.issues[0].message).toBe('amount debe ser mayor a 0');
  });

  it('coacciona montos válidos numéricos y strings numéricos positivos', () => {
    const res = transactionCreateSchema.safeParse({
      type: 'EXPENSE',
      amount: '1500.50',
      description: 'Hosting',
    });
    expect(res.success).toBe(true);
    expect(res.data.amount).toBe(1500.5);
  });

  it('rechaza date inválida y coacciona fechas ISO válidas a Date con mensaje en español', () => {
    const invalida = transactionCreateSchema.safeParse({
      type: 'INCOME',
      amount: 100,
      description: 'd',
      date: 'fecha-totalmente-invalida',
    });
    expect(invalida.success).toBe(false);
    expect(invalida.error.issues[0].message).toBe('date inválida');

    const valida = transactionCreateSchema.safeParse({
      type: 'INCOME',
      amount: 100,
      description: 'd',
      date: '2026-03-29T10:00:00Z',
    });
    expect(valida.success).toBe(true);
    expect(valida.data.date).toBeInstanceOf(Date);
  });

  it('valida query params de transacciones [RV284-M2]', () => {
    const res = transactionsQuerySchema.safeParse({
      clientId: '  cl_1  ',
      projectId: ' pr_2 ',
    });
    expect(res.success).toBe(true);
    expect(res.data.clientId).toBe('cl_1');
    expect(res.data.projectId).toBe('pr_2');
  });

  it('valida filtros avanzados: type, search, from, to, page y limit (#229)', () => {
    const valido = transactionsQuerySchema.safeParse({
      type: 'INCOME',
      search: '  hosting  ',
      from: '2026-01-01',
      to: '2026-12-31',
      page: '2',
      limit: '20',
    });
    expect(valido.success).toBe(true);
    expect(valido.data.type).toBe('INCOME');
    expect(valido.data.search).toBe('hosting');
    expect(valido.data.from).toBeInstanceOf(Date);
    expect(valido.data.to).toBeInstanceOf(Date);
    expect(valido.data.page).toBe(2);
    expect(valido.data.limit).toBe(20);
  });

  it('transforma strings vacíos de query params en undefined (#229)', () => {
    const res = transactionsQuerySchema.safeParse({
      type: '',
      search: '   ',
      from: '',
      to: '',
      page: '',
      limit: '',
      clientId: '',
      projectId: '   ',
    });
    expect(res.success).toBe(true);
    expect(res.data.type).toBeUndefined();
    expect(res.data.search).toBeUndefined();
    expect(res.data.from).toBeUndefined();
    expect(res.data.to).toBeUndefined();
    expect(res.data.page).toBeUndefined();
    expect(res.data.limit).toBeUndefined();
    expect(res.data.clientId).toBeUndefined();
    expect(res.data.projectId).toBeUndefined();
  });

  it('rechaza type, fechas o límites inválidos en query params con mensajes claros (#229)', () => {
    const resType = transactionsQuerySchema.safeParse({ type: 'OTRO' });
    expect(resType.success).toBe(false);
    expect(resType.error.issues[0].message).toBe(
      'type inválido (debe ser INCOME o EXPENSE)',
    );

    const resFrom = transactionsQuerySchema.safeParse({
      from: 'fecha-invalida',
    });
    expect(resFrom.success).toBe(false);
    expect(resFrom.error.issues[0].message).toBe(
      'from debe ser una fecha válida',
    );

    const resLimit = transactionsQuerySchema.safeParse({ limit: '150' });
    expect(resLimit.success).toBe(false);
    expect(resLimit.error.issues[0].message).toBe('limit no puede superar 100');
  });
});

describe('Mensajes en español de campos faltantes y de tipo [RV284-M4][RV284-M5]', () => {
  const base = { type: 'INCOME', description: 'd' };
  const mensaje = (r) => r.error.issues.map((i) => i.message);

  it('amount ausente responde "amount es requerido" [RV284-M4]', () => {
    const r = transactionCreateSchema.safeParse(base);
    expect(r.success).toBe(false);
    expect(mensaje(r)).toEqual(['amount es requerido']);
  });

  it('amount vacío o con espacios no se convierte en 0 [RV284-M4]', () => {
    for (const amount of ['', '   ']) {
      const r = transactionCreateSchema.safeParse({ ...base, amount });
      expect(r.success).toBe(false);
      expect(mensaje(r)).toEqual(['amount debe ser un número válido']);
    }
  });

  it('los textos opcionales de clientes rechazan tipos no string en español [RV284-M5]', () => {
    const r = clientCreateSchema.safeParse({
      firstName: 'A',
      lastName: 'B',
      email: 5,
      phone: {},
      company: 7,
      website: 3,
      avatar: [],
      notes: true,
    });
    expect(r.success).toBe(false);
    const msgs = mensaje(r);
    expect(msgs).toHaveLength(6);
    for (const m of msgs) expect(m).toMatch(/debe ser texto$/);
  });

  it('category, projectId y clientId de transacciones rechazan tipos no string en español [RV284-M5]', () => {
    const r = transactionCreateSchema.safeParse({
      ...base,
      amount: 1,
      category: 1,
      projectId: {},
      clientId: [],
    });
    expect(r.success).toBe(false);
    const msgs = mensaje(r);
    expect(msgs).toHaveLength(3);
    for (const m of msgs) expect(m).toMatch(/debe ser texto$/);
  });

  it('las consultas con parámetros repetidos (arreglo) responden en español [RV284-M5]', () => {
    const c = clientsQuerySchema.safeParse({ search: ['a', 'b'] });
    expect(c.success).toBe(false);
    expect(mensaje(c)).toEqual(['search debe ser texto']);
    const t = transactionsQuerySchema.safeParse({
      clientId: ['a', 'b'],
      projectId: ['c', 'd'],
    });
    expect(t.success).toBe(false);
    expect(mensaje(t)).toEqual([
      'clientId debe ser texto',
      'projectId debe ser texto',
    ]);
  });
});
