import express from 'express';
import session from 'express-session';
import path from 'path';
import authRouter from './routes/auth';
import reportsRouter from './routes/reports';
import usersRouter from './routes/users';
import auditRouter from './routes/audit';
import './types';

export function createApp(): express.Application {
  const app = express();

  app.set('trust proxy', 1);
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Production: use a persistent session store (Redis or similar), enforce HTTPS,
  // set secure: true, and use a secrets manager for SESSION_SECRET.
  app.use(session({
    secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 8 * 60 * 60 * 1000, // 8 hours
    },
  }));

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/reports', reportsRouter);
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1/audit-log', auditRouter);

  // Serve static build in production
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, '../../dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  return app;
}
