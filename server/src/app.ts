import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { env } from './config/env';
import authRoutes from './routes/auth.routes';
import eventRoutes from './routes/event.routes';
import adminRoutes from './routes/admin.routes';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';

export const app = express();

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(cors({
  origin: env.clientOrigin,
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(path.resolve(process.cwd(), env.uploadDirectory)));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/admin', adminRoutes);

if (env.isProduction) {
  const clientDirectory = path.resolve(process.cwd(), 'client/dist');
  app.use(express.static(clientDirectory));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDirectory, 'index.html'));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);
