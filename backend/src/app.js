import express from 'express';
import helmet from 'helmet';
import { errorHandler } from './middlewares/errorHandler.js';
import { corsMiddleware } from './middlewares/cors.js';
import { requestId } from './middlewares/requestId.js';
import { AppError } from './utils/AppError.js';
import { prisma } from './lib/prisma.js';
import { logger } from './lib/logger.js';
import authRoutes from './routes/auth.route.js';
import passkeyRoutes from './routes/passkey.route.js';
import userRoutes from './routes/user.route.js';
import statsRoutes from './routes/stats.route.js';
import clientRoutes from './routes/client.route.js';
import projectRoutes from './routes/project.route.js';
import transactionRoutes from './routes/transaction.route.js';
import contactRoutes from './routes/contact.route.js';
import publicRoutes from './routes/public.route.js';
import { testimonialRoutes, teamRoutes } from './routes/contenido.route.js';
import { leerTrustProxy } from './utils/trustProxy.js';

export const app = express();

app.disable('x-powered-by');

// Detrás de un proxy (nginx, Docker), cantidad de saltos en los que se confía para leer la IP
// real del cliente. Sin esto, el límite de contacto contaría a todas las visitas como una sola.
const saltosDeProxy = leerTrustProxy(process.env.TRUST_PROXY);
if (saltosDeProxy !== undefined) {
  app.set('trust proxy', saltosDeProxy);
}

app.use(requestId);
app.use(helmet());
app.use(corsMiddleware());
app.use(express.json({ limit: '100kb' }));

app.use('/api/auth/passkeys', passkeyRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/testimonials', testimonialRoutes);
app.use('/api/team', teamRoutes);

// Espera máxima a la base antes de dar el servicio por caído.
const ESPERA_BASE_MS = 3000;

app.get('/api/health', async (req, res, next) => {
  let temporizador;
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, rechazar) => {
        temporizador = setTimeout(
          () => rechazar(new Error('La base no contestó a tiempo')),
          ESPERA_BASE_MS,
        );
      }),
    ]);
    return res.json({ status: 'ok' });
  } catch (error) {
    logger.error({ err: error }, 'Health check: la base de datos no responde');
    return next(
      new AppError('Base de datos no disponible', 503, 'DB_UNAVAILABLE'),
    );
  } finally {
    clearTimeout(temporizador);
  }
});

// Cualquier ruta que no coincidió con ninguna de arriba
app.use((req, res, next) => {
  next(new AppError('Ruta no encontrada', 404, 'NOT_FOUND'));
});

app.use(errorHandler);
