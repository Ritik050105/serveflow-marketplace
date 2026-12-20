import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { errorHandler } from './lib/errors';
import {
  hppQueryGuard,
  noStoreHeaders,
  pathTraversalAndUrlGuard,
  prototypePollutionGuard,
  securityHeaders,
  strictJsonContentType,
} from './middleware/security';
import { csrfProtection } from './middleware/auth';
import authRoutes from './routes/auth.routes';
import servicesRoutes from './routes/services.routes';
import bookingsRoutes from './routes/bookings.routes';
import reviewsRoutes from './routes/reviews.routes';
import adminRoutes from './routes/admin.routes';

const DEV_ALLOWED_ORIGIN_RE =
  /^http:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})(:\d+)?$/;

const app = express();

app.disable('x-powered-by');
app.use(securityHeaders);
app.use(pathTraversalAndUrlGuard);
app.use(hppQueryGuard);

app.use(
  cors({
    origin: (requestOrigin, callback) => {
      if (!requestOrigin) {
        callback(null, true);
        return;
      }
      if (env.corsOrigins.includes(requestOrigin)) {
        callback(null, true);
        return;
      }
      if (!env.isProd && DEV_ALLOWED_ORIGIN_RE.test(requestOrigin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'If-None-Match'],
    exposedHeaders: ['ETag', 'X-Cache'],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  }),
);

app.use(strictJsonContentType);
app.use(express.json({ limit: '100kb', strict: true }));
app.use(prototypePollutionGuard);
app.use(csrfProtection);

app.get('/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', noStoreHeaders, authRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/bookings', noStoreHeaders, bookingsRoutes);
app.use('/api/bookings', noStoreHeaders, reviewsRoutes);
app.use('/api/admin', noStoreHeaders, adminRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found', code: 'NOT_FOUND' });
});

app.use(errorHandler);

export default app;
