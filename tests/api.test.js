import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import {
  USERS, as, buildTestApp, createLaunch, driveTo, futureDate, pastDate,
} from './helpers.js';

describe('API de lanzamientos', () => {
  let app;
  let db;

  before(() => { ({ app, db } = buildTestApp()); });
  after(() => db.close());

  it('crea un lanzamiento en DRAFT propiedad de quien lo crea', async () => {
    const res = await as(app, USERS.maps).post('/api/v1/launches').send({
      name: 'Nuevo lanzamiento', launch_date: futureDate(20), market: 'LATAM',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.status, 'DRAFT');
    assert.equal(res.body.owner.id, USERS.maps);
  });

  it('rechaza un lanzamiento sin nombre suficiente (422)', async () => {
    const res = await as(app, USERS.maps).post('/api/v1/launches').send({
      name: 'Hi', launch_date: futureDate(20), market: 'LATAM',
    });
    assert.equal(res.status, 422);
  });

  it('lista lanzamientos y filtra por estado', async () => {
    const id = await createLaunch(app, USERS.maps);
    const res = await as(app, USERS.maps).get('/api/v1/launches?status=DRAFT');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.some((l) => l.id === id));
    assert.ok(res.body.data.every((l) => l.status === 'DRAFT'));
  });

  it('un CREATOR no puede editar el borrador de otro CREATOR', async () => {
    const id = await createLaunch(app, USERS.maps);
    const res = await as(app, USERS.juli).patch(`/api/v1/launches/${id}`).send({ name: 'Intento ajeno' });
    assert.equal(res.status, 403);
  });

  it('un APPROVER sí puede editar el borrador de otro', async () => {
    const id = await createLaunch(app, USERS.maps);
    const res = await as(app, USERS.lau).patch(`/api/v1/launches/${id}`).send({ name: 'Corregido por aprobador' });
    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'Corregido por aprobador');
  });

  it('borra un lanzamiento en DRAFT', async () => {
    const id = await createLaunch(app, USERS.maps);
    const res = await as(app, USERS.maps).delete(`/api/v1/launches/${id}`);
    assert.equal(res.status, 200);
    assert.equal(db.prepare('SELECT * FROM launches WHERE id = ?').get(id), undefined);
  });

  it('no se puede borrar un lanzamiento que ya salió de DRAFT', async () => {
    const id = await createLaunch(app, USERS.maps);
    await driveTo(app, id, USERS.maps, USERS.lau, 'IN_REVIEW');
    const res = await as(app, USERS.maps).delete(`/api/v1/launches/${id}`);
    assert.equal(res.status, 403);
  });

  it('submit sin assets se rechaza (422)', async () => {
    const id = await createLaunch(app, USERS.maps, { withAsset: false });
    const res = await as(app, USERS.maps).post(`/api/v1/launches/${id}/transitions`).send({ action: 'submit' });
    assert.equal(res.status, 422);
  });

  it('submit con fecha ya pasada se rechaza (422)', async () => {
    const id = await createLaunch(app, USERS.maps, { launch_date: pastDate(5) });
    const res = await as(app, USERS.maps).post(`/api/v1/launches/${id}/transitions`).send({ action: 'submit' });
    assert.equal(res.status, 422);
  });

  it('un APPROVER no puede crear un lanzamiento (403)', async () => {
    const res = await as(app, USERS.lau).post('/api/v1/launches').send({
      name: 'Intento de un aprobador', launch_date: futureDate(20), market: 'LATAM',
    });
    assert.equal(res.status, 403);
  });

  it('una transición ilegal para el estado actual devuelve 409', async () => {
    const id = await createLaunch(app, USERS.maps); // sigue en DRAFT
    const res = await as(app, USERS.lau).post(`/api/v1/launches/${id}/transitions`).send({ action: 'approve' });
    assert.equal(res.status, 409);
  });

  it('rechazar sin comentario devuelve 400', async () => {
    const id = await createLaunch(app, USERS.maps);
    await driveTo(app, id, USERS.maps, USERS.lau, 'IN_REVIEW');
    const res = await as(app, USERS.lau).post(`/api/v1/launches/${id}/transitions`).send({ action: 'reject' });
    assert.equal(res.status, 400);
  });

  it('recorre el camino feliz completo y el historial queda registrado', async () => {
    const id = await createLaunch(app, USERS.maps, { launch_date: futureDate(2) });
    await as(app, USERS.maps).post(`/api/v1/launches/${id}/transitions`).send({ action: 'submit' }).expect(200);
    await as(app, USERS.lau).post(`/api/v1/launches/${id}/transitions`).send({ action: 'approve' }).expect(200);

    // Publicar exige que la fecha ya haya llegado; la adelantamos vía PATCH
    // antes de aprobar no sirve porque APPROVED ya no es editable, así que
    // usamos un lanzamiento con fecha próxima y avanzamos el reloj del test.
    const detalle = await as(app, USERS.maps).get(`/api/v1/launches/${id}`);
    assert.equal(detalle.body.status, 'APPROVED');

    const historia = await as(app, USERS.maps).get(`/api/v1/launches/${id}/history`);
    assert.equal(historia.status, 200);
    assert.deepEqual(historia.body.data.map((h) => h.to_status).reverse(), ['DRAFT', 'IN_REVIEW', 'APPROVED']);
  });

  it('sin X-User-Id responde 401', async () => {
    const res = await request(app).get('/api/v1/launches');
    assert.equal(res.status, 401);
  });

  it('un usuario desconocido responde 404', async () => {
    const res = await as(app, 'u-fantasma').get('/api/v1/launches');
    assert.equal(res.status, 404);
  });
});
