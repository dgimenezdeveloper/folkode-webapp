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

  const { password: _, ...userWithoutPassword } = user;

  const authSecret = process.env.AUTH_SECRET;
  if (!authSecret) {
    return { error: 'NO_SECRET' };
  }

  const token = jwt.sign({ userId: user.id, role: user.role }, authSecret, {
    expiresIn: '7d',
  });

  return { user: userWithoutPassword, token };
}
