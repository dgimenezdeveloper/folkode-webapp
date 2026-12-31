import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { prisma } from '../../src/lib/prisma.js';

const raizBackend = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
let migrado = false;

// Sin ninguna base configurada, en una máquina local las pruebas que la usan se omiten.
// En CI corren siempre, para que la falta de base haga fallar.
export function correnLasPruebasConBase(env = process.env) {
  return Boolean(env.CI || env.TEST_DATABASE_URL || env.DATABASE_URL);
}

export function validarBaseDePruebas() {
  const url = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'Falta TEST_DATABASE_URL (o DATABASE_URL apuntando a una base *_test) para correr las pruebas de integración.',
    );
  }

  let nombreDb;
  try {
    nombreDb = new URL(url).pathname.replace(/^\/+/, '');
  } catch {
    throw new Error('La URL de la base de pruebas no es válida.');
  }

  if (!nombreDb.endsWith('_test')) {
    throw new Error(
      `Por seguridad, las pruebas de integración solo corren contra una base *_test (recibido: "${nombreDb}"). Configurá TEST_DATABASE_URL.`,
    );
  }

  return url;
}

export function prepararBaseDePruebas() {
  const url = validarBaseDePruebas();
  if (migrado) return;

  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  execFileSync(
    npx,
    ['prisma', 'migrate', 'deploy', '--schema=prisma/schema.prisma'],
    {
      cwd: raizBackend,
      env: { ...process.env, DATABASE_URL: url },
      stdio: 'pipe',
    },
  );
  migrado = true;
}

export async function limpiarBase() {
  validarBaseDePruebas();
  await prisma.$transaction([
    prisma.projectSubsection.deleteMany(),
    prisma.projectSection.deleteMany(),
    prisma.projectImage.deleteMany(),
    prisma.transaction.deleteMany(),
    prisma.testimonial.deleteMany(),
    prisma.project.deleteMany(),
    prisma.client.deleteMany(),
    prisma.contactMessage.deleteMany(),
    prisma.teamMember.deleteMany(),
    prisma.session.deleteMany(),
    prisma.account.deleteMany(),
    prisma.verificationToken.deleteMany(),
    prisma.webAuthnChallenge.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

export async function crearUsuarioDePrueba({
  email,
  password,
  role = 'ADMIN',
  firstName,
  lastName,
  name,
  active = true,
}) {
  const fName = firstName ?? (name ? name.trim().split(' ')[0] : 'Usuario');
  const lName =
    lastName ??
    (name ? name.trim().split(' ').slice(1).join(' ') : 'de prueba');
  const passwordHash = await bcrypt.hash(password, 4);
  return prisma.user.create({
    data: {
      email,
      firstName: fName,
      lastName: lName,
      role,
      active,
      password: passwordHash,
    },
  });
}
