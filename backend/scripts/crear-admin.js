// Crea el primer usuario administrador. El email y la contraseña llegan por variables de entorno
// (ADMIN_EMAIL, ADMIN_PASSWORD), nunca como argumento. Ver docs/despliegue.md.
import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';
import { crearAdmin } from '../src/services/admin.service.js';

try {
  const usuario = await crearAdmin(prisma, {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  console.log(`Administrador creado: ${usuario.email}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
