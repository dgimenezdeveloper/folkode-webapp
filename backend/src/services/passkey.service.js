import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import bcrypt from 'bcryptjs';
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/prisma.js';
import { NOMBRE_DEL_SITIO, origenesDelPanel, rpIdPara, rpIdsPermitidos } from '../lib/webauthn.js';
import { AppError } from '../utils/AppError.js';
import { emitirSesion } from './auth.service.js';

const VIGENCIA_DEL_DESAFIO_MS = 5 * 60 * 1000;
const INGRESO = 'ingreso';
const REGISTRO = 'registro';

const rechazado = () => new AppError('No se pudo verificar la huella', 401, 'PASSKEY_REJECTED');

async function guardarDesafio(challenge, purpose, userId = null) {
  await prisma.webAuthnChallenge.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await prisma.webAuthnChallenge.create({
    data: { challenge, purpose, userId, expiresAt: new Date(Date.now() + VIGENCIA_DEL_DESAFIO_MS) },
  });
}

// Borrar y contar en un solo paso: dos pedidos con el mismo desafío no pueden pasar los dos.
async function consumirDesafio(respuesta, purpose, userId = null) {
  let challenge;
  try {
    challenge = JSON.parse(Buffer.from(respuesta.response.clientDataJSON, 'base64url').toString()).challenge;
  } catch {
    return null;
  }
  if (typeof challenge !== 'string') return null;

  const { count } = await prisma.webAuthnChallenge.deleteMany({
    where: { challenge, purpose, userId, expiresAt: { gt: new Date() } },
  });
  return count === 1 ? challenge : null;
}

const resumen = ({ id, name, createdAt, lastUsedAt }) => ({
  id,
  nombre: name,
  creadoEn: createdAt,
  usadoEn: lastUsedAt,
});

export async function listar(userId) {
  const llaves = await prisma.passkey.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  return llaves.map(resumen);
}

export async function opcionesDeRegistro(userId, password, origen) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { passkeys: true } });
  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('La contraseña no es correcta', 403, 'WRONG_PASSWORD');
  }

  const opciones = await generateRegistrationOptions({
    rpName: NOMBRE_DEL_SITIO,
    rpID: rpIdPara(origen),
    userName: user.email,
    userDisplayName: user.name ?? user.email,
    userID: new TextEncoder().encode(user.id),
    excludeCredentials: user.passkeys.map(({ id, transports }) => ({ id, transports })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
  });
  await guardarDesafio(opciones.challenge, REGISTRO, userId);
  return opciones;
}

export async function registrar(userId, nombre, respuesta) {
  const invalido = () => new AppError('No se pudo activar este dispositivo', 400, 'PASSKEY_INVALID');
  const challenge = await consumirDesafio(respuesta, REGISTRO, userId);
  if (!challenge) throw invalido();

  let resultado;
  try {
    resultado = await verifyRegistrationResponse({
      response: respuesta,
      expectedChallenge: challenge,
      expectedOrigin: origenesDelPanel(),
      expectedRPID: rpIdsPermitidos(),
      requireUserVerification: true,
    });
  } catch (error) {
    logger.warn({ err: error }, 'Registro de passkey rechazado');
    throw invalido();
  }
  if (!resultado.verified) throw invalido();

  const { id, publicKey, counter, transports } = resultado.registrationInfo.credential;
  const llave = await prisma.passkey.create({
    data: { id, userId, publicKey, counter, transports: transports ?? [], name: nombre },
  });
  return resumen(llave);
}

export async function opcionesDeIngreso(credentialId, origen) {
  const opciones = await generateAuthenticationOptions({
    rpID: rpIdPara(origen),
    userVerification: 'required',
    allowCredentials: credentialId ? [{ id: credentialId }] : [],
  });
  await guardarDesafio(opciones.challenge, INGRESO);
  return opciones;
}

// Devuelve la llave si la firma es válida. No abre ninguna sesión.
async function verificar(respuesta) {
  const challenge = await consumirDesafio(respuesta, INGRESO);
  if (!challenge) throw rechazado();

  const llave = await prisma.passkey.findUnique({ where: { id: respuesta.id }, include: { user: true } });
  if (!llave) throw new AppError('Este dispositivo fue dado de baja', 401, 'UNKNOWN_PASSKEY');

  let resultado;
  try {
    resultado = await verifyAuthenticationResponse({
      response: respuesta,
      expectedChallenge: challenge,
      expectedOrigin: origenesDelPanel(),
      expectedRPID: rpIdsPermitidos(),
      credential: {
        id: llave.id,
        publicKey: new Uint8Array(llave.publicKey),
        counter: Number(llave.counter),
        transports: llave.transports,
      },
      requireUserVerification: true,
    });
  } catch (error) {
    logger.warn({ err: error }, 'Ingreso con passkey rechazado');
    throw rechazado();
  }
  if (!resultado.verified) throw rechazado();

  await prisma.passkey.update({
    where: { id: llave.id },
    data: { counter: resultado.authenticationInfo.newCounter, lastUsedAt: new Date() },
  });
  return llave;
}

export const ingresar = async (respuesta) => emitirSesion((await verificar(respuesta)).user);

// Para desbloquear la pantalla: la sesión ya está abierta, no hace falta otra.
export const comprobar = async (respuesta) => {
  await verificar(respuesta);
};

// Dar de baja sube la versión de sesión: corta las sesiones abiertas, también la del celular perdido.
export async function darDeBaja(userId, id) {
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.passkey.deleteMany({ where: { id, userId } });
    if (count === 0) throw new AppError('Dispositivo no encontrado', 404, 'NOT_FOUND');
    await tx.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } });
  });
}
