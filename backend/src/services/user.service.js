import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';

const selectPublico = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  role: true,
  active: true,
  createdAt: true,
  updatedAt: true,
};

export async function list() {
  return prisma.user.findMany({
    select: selectPublico,
    orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
  });
}

export async function getById(id) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: selectPublico,
  });
  if (!user) throw new AppError('Usuario no encontrado', 404, 'USER_NOT_FOUND');
  return user;
}

export async function create(data) {
  const { email, firstName, lastName, password, role, active = true } = data;

  const existente = await prisma.user.findUnique({ where: { email } });
  if (existente) {
    throw new AppError(
      'Ya existe un usuario con ese email',
      409,
      'USER_EMAIL_EXISTS',
    );
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  return prisma.user.create({
    data: {
      email,
      firstName,
      lastName,
      password: hashedPassword,
      role,
      active,
    },
    select: selectPublico,
  });
}

export async function update(id, data, currentUserId) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing)
    throw new AppError('Usuario no encontrado', 404, 'USER_NOT_FOUND');

  // Protecciones de auto-bloqueo para el usuario que ejecuta la acción
  if (id === currentUserId) {
    if (data.active === false) {
      throw new AppError(
        'No podés desactivar tu propia cuenta',
        400,
        'CANNOT_DEACTIVATE_SELF',
      );
    }
    if (data.role && data.role !== 'ADMIN') {
      throw new AppError(
        'No podés quitarte el rol de administrador',
        400,
        'CANNOT_DEMOTE_SELF',
      );
    }
  }

  // Protección para no dejar el sistema sin administradores activos
  if (
    existing.role === 'ADMIN' &&
    (data.active === false || (data.role && data.role !== 'ADMIN'))
  ) {
    const activeAdmins = await prisma.user.count({
      where: { role: 'ADMIN', active: true, id: { not: id } },
    });
    if (activeAdmins === 0) {
      throw new AppError(
        'No podés desactivar o degradar al único administrador activo',
        400,
        'LAST_ADMIN',
      );
    }
  }

  if (data.email && data.email !== existing.email) {
    const emailEnUso = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (emailEnUso) {
      throw new AppError(
        'Ya existe un usuario con ese email',
        409,
        'USER_EMAIL_EXISTS',
      );
    }
  }

  const updateData = { ...data };
  if (data.password) {
    updateData.password = await bcrypt.hash(data.password, 10);
  }

  // Al desactivar un usuario o cambiarle la contraseña, se incrementa tokenVersion para cortar sesiones activas
  if (data.active === false || data.password) {
    updateData.tokenVersion = { increment: 1 };
  }

  return prisma.user.update({
    where: { id },
    data: updateData,
    select: selectPublico,
  });
}

export async function cambiarPassword(
  userId,
  { currentPassword, newPassword },
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.active) {
    throw new AppError(
      'Usuario no encontrado o inactivo',
      404,
      'USER_NOT_FOUND',
    );
  }

  const coincide =
    user.password && (await bcrypt.compare(currentPassword, user.password));
  if (!coincide) {
    throw new AppError(
      'La contraseña actual es incorrecta',
      400,
      'WRONG_CURRENT_PASSWORD',
    );
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });

  return { message: 'Contraseña actualizada correctamente' };
}