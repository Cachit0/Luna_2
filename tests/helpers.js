import request from 'supertest';
import { createApp } from '../src/backend/app.js';
import { createDb } from '../src/backend/db/index.js';
import { seed } from '../src/backend/db/seed.js';

export const USERS = {
  maps: 'u-maps', // CREATOR — Maria Paula Suarez
  juli: 'u-juli', // CREATOR — Maria Juliana Cerquera
  lau: 'u-lau', // APPROVER — Laura Ceron
  juan: 'u-juan', // APPROVER — Juan Pablo Castaño
};

export function buildTestApp({ withSeed = true } = {}) {
  const db = createDb(':memory:');
  if (withSeed) seed(db, { quiet: true });

  const app = createApp(db, { logger: { error() {}, warn() {}, log() {} } });
  return { app, db };
}

//Cliente con la identidad ya puesta: `as(app, USERS.ana).get('/…')`.
export function as(app, userId) {
  const client = request(app);
  return {
    get: (url) => client.get(url).set('X-User-Id', userId),
    post: (url) => client.post(url).set('X-User-Id', userId),
    patch: (url) => client.patch(url).set('X-User-Id', userId),
    delete: (url) => client.delete(url).set('X-User-Id', userId),
  };
}

export const futureDate = (days = 30) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
export const pastDate = (days = 30) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

/** Crea un lanzamiento en DRAFT, opcionalmente con un asset. */
export async function createLaunch(app, ownerId, overrides = {}) {
  const { withAsset = true, ...campos } = overrides;

  const respuesta = await as(app, ownerId).post('/api/v1/launches').send({
    name: 'Lanzamiento de prueba',
    description: 'Descripción de prueba',
    launch_date: futureDate(30),
    market: 'LATAM',
    ...campos,
  });

  if (respuesta.status !== 201) {
    throw new Error(`No se pudo crear el lanzamiento: ${JSON.stringify(respuesta.body)}`);
  }

  if (withAsset) {
    await as(app, ownerId).post(`/api/v1/launches/${respuesta.body.id}/assets`).send({
      type: 'IMAGE', name: 'key-visual.jpg', url: 'https://assets.example.com/kv.jpg',
    });
  }

  return respuesta.body.id;
}

//Lleva un lanzamiento hasta el estado indicado usando la API real.
export async function driveTo(app, launchId, ownerId, approverId, target) {
  if (target === 'DRAFT') return;

  await as(app, ownerId).post(`/api/v1/launches/${launchId}/transitions`).send({ action: 'submit' });
  if (target === 'IN_REVIEW') return;

  await as(app, approverId).post(`/api/v1/launches/${launchId}/transitions`).send({ action: 'approve' });
  if (target === 'APPROVED') return;

  await as(app, approverId).post(`/api/v1/launches/${launchId}/transitions`).send({ action: 'publish' });
}

//Estado según la proyección y según la última fila del historial (INV-1).
export function statusPair(db, launchId) {
  const proyeccion = db.prepare('SELECT status FROM launches WHERE id = ?').get(launchId)?.status;
  const historial = db
    .prepare('SELECT to_status FROM status_history WHERE launch_id = ? ORDER BY id DESC LIMIT 1')
    .get(launchId)?.to_status;
  return { proyeccion, historial };
}

export const transitionFor = (body, action) => body.available_transitions.find((t) => t.action === action);
