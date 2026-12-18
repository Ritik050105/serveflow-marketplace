import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { errorHandler } from './lib/errors';
import { securityHeaders } from './middleware/security';
import { csrfProtection } from './middleware/auth';
import authRoutes from './routes/auth.routes';
import servicesRoutes from './routes/services.routes';
import bookingsRoutes from './routes/bookings.routes';
import reviewsRoutes from './routes/reviews.routes';
import adminRoutes from './routes/admin.routes';

const app = express();

app.disable('x-powered-by');
app.use(securityHeaders);

app.use(
  cors({
    origin: (requestOrigin, callback) => {
      if (!requestOrigin) {
        callback(null, true);
        return;
      }
      if (!env.isProd && env.corsOrigin.trim() === '*') {
        callback(null, true);
        return;
      }
      if (env.corsOrigins.includes(requestOrigin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS policy'));
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  }),
);
app.use(express.json({ limit: '100kb' }));
app.use(csrfProtection);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/bookings', reviewsRoutes);
app.use('/api/admin', adminRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found', code: 'NOT_FOUND' });
});

app.use(errorHandler);

export default app;
