import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

import { config as defaultConfig } from './config.js';
import { createLaunchService } from './launches.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { createIdentityMiddleware } from './middleware/identity.js';
import { createAssetsRouter } from './routes/assets.routes.js';
import { createCalendarRouter } from './routes/calendar.routes.js';
import { createLaunchesRouter } from './routes/launches.routes.js';
import { createMetaRouter } from './routes/meta.routes.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(here, '../../dist');

//Composes the app from an already-open connection. Receiving `db` instead of importing it lets each test spin up its own in-memory database without touching the real file.
export function createApp(db, overrides = {}) {
  const config = { ...defaultConfig, ...overrides };
  const launchService = createLaunchService(db);
  const identity = createIdentityMiddleware(launchService);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/v1/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // From here on, every request needs an identified actor.
  const api = express.Router();
  api.use(identity);
  api.use('/launches/:id/assets', createAssetsRouter({ launchService }));
  api.use('/launches', createLaunchesRouter({ launchService }));
  api.use('/calendar', createCalendarRouter({ launchService }));
  api.use('/', createMetaRouter({ launchService }));
  app.use('/api/v1', api);

  // In development, Vite serves the client; in production, this same process does.
  if (config.serveStatic) {
    app.use(express.static(DIST_DIR));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
