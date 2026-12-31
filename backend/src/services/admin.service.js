import bcrypt from 'bcryptjs';
import { loginSchema } from '../validations/auth.validation.js';

const LARGO_MINIMO = 12;
// bcrypt ignora lo que pasa de 72 bytes.
const BYTES_MAXIMOS = 72;

// Crea un usuario ADMIN sin datos de ejemplo, para el primer acceso en un servidor (#327).
// No pisa usuarios existentes. El email se valida igual que en el login.
export async function crearAdmin(
  db,
  { email, password, name = 'Administrador', firstName, lastName },
) {
  const validado = loginSchema.safeParse({ email, password });
  if (!validado.success) {
    throw new Error(validado.error.issues[0].message);
  }
  if (password.length < LARGO_MINIMO) {
    throw new Error(
      `La contraseña necesita al menos ${LARGO_MINIMO} caracteres`,
    );
  }
  if (Buffer.byteLength(password) > BYTES_MAXIMOS) {
    throw new Error(`La contraseña no puede pasar de ${BYTES_MAXIMOS} bytes`);
  }

  const correo = validado.data.email;
  if (await db.user.findUnique({ where: { email: correo } })) {
    throw new Error(`Ya existe un usuario con el email ${correo}`);
  }

  const fName =
    firstName ?? (name ? name.trim().split(' ')[0] : 'Administrador');
  const lName =
    lastName ?? (name ? name.trim().split(' ').slice(1).join(' ') : '');

  return db.user.create({
    data: {
      email: correo,
      firstName: fName,
      lastName: lName,
      role: 'ADMIN',
      password: await bcrypt.hash(password, 10),
    },
  });
}
