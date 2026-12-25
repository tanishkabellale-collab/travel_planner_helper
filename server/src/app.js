import express from 'express';
import cors from 'cors';
import { serverConfig } from './config.js';
import { createPhrasebookRouter } from './modules/phrasebook/routes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp(db, options = {}) {
  const app = express();
  const allowedOrigins = options.corsOrigins || serverConfig.corsOrigins;

  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin, curl, or server-to-server requests without an Origin header.
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: false,
    })
  );
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    const dbCheck = db.prepare('SELECT 1 AS ok').get();
    res.json({
      status: 'ok',
      database: dbCheck?.ok === 1 ? 'connected' : 'error',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/phrasebook', createPhrasebookRouter(db));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
