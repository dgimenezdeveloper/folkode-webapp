import express from 'express';
import cors from 'cors';
import { errorHandler } from './middlewares/errorHandler.js';
import { AppError } from './utils/AppError.js';
import authRoutes from './routes/auth.route.js';
import statsRoutes from './routes/stats.route.js';
import clientRoutes from './routes/client.route.js';
import projectRoutes from './routes/project.route.js';
import transactionRoutes from './routes/transaction.route.js';
import contactRoutes from './routes/contact.route.js';
import { leerTrustProxy } from './utils/trustProxy.js';

export const app = express();

// Detrás de un proxy (nginx, Docker), cantidad de saltos en los que se confía para leer la IP
// real del cliente. Sin esto, el límite de contacto contaría a todas las visitas como una sola.
const saltosDeProxy = leerTrustProxy(process.env.TRUST_PROXY);
if (saltosDeProxy !== undefined) {
  app.set('trust proxy', saltosDeProxy);
}

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/contact', contactRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Cualquier ruta que no coincidió con ninguna de arriba
app.use((req, res, next) => {
  next(new AppError('Ruta no encontrada', 404, 'NOT_FOUND'));
});

app.use(errorHandler);
