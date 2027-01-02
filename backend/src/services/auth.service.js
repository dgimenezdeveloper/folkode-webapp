import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';

export async function login(email, password) {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !user.password) {
    return { error: 'INVALID_CREDENTIALS' };
  }

  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) {
    return { error: 'INVALID_CREDENTIALS' };
  }

  return emitirSesion(user);
}

// La usan el ingreso con contraseña y el ingreso con huella.
export function emitirSesion(user) {
  const { password: _, tokenVersion, passkeys: __, ...publico } = user;

  const authSecret = process.env.AUTH_SECRET;
  if (!authSecret) {
    return { error: 'NO_SECRET' };
  }

  // Igual que DURACION_SESION del frontend (vencimiento.ts).
  const token = jwt.sign({ userId: user.id, role: user.role, tv: tokenVersion ?? 0 }, authSecret, {
    expiresIn: '21d',
  });

  return { user: publico, token };
}

// Los tokens llevan la versión con la que se emitieron: al subirla dejan de valer todos.
export async function cerrarSesiones(userId) {
  await prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } });
}
