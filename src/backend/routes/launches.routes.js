import { Router } from 'express';
import { toDetailDTO, toHistoryDTO, toListItemDTO } from './presenters.js';

export function createLaunchesRouter({ launchService }) {
  const router = Router();

  const requireEditable = (req, _res, next) => {
    try {
      launchService.assertEditable(req.params.id, req.actor);
      next();
    } catch (err) { next(err); }
  };

  router.get('/', (req, res, next) => {
    try {
      const { q, status, market, from, to, owner_id: ownerId } = req.query;
      const { rows, countsByStatus } = launchService.list({ q, status, market, from, to, ownerId });
      res.json({ data: rows.map(toListItemDTO), meta: { total: rows.length, counts_by_status: countsByStatus } });
    } catch (err) { next(err); }
  });

  router.post('/', (req, res, next) => {
    try {
      const launch = launchService.create({ data: req.body, actor: req.actor });
      res.status(201).json(toDetailDTO(launch));
    } catch (err) { next(err); }
  });

  router.get('/:id', (req, res, next) => {
    try {
      res.json(toDetailDTO(launchService.detail(req.params.id, req.actor)));
    } catch (err) { next(err); }
  });

  router.patch('/:id', requireEditable, (req, res, next) => {
    try {
      const launch = launchService.update({ launchId: req.params.id, data: req.body, actor: req.actor });
      res.json(toDetailDTO(launch));
    } catch (err) { next(err); }
  });

  router.delete('/:id', (req, res, next) => {
    try {
      res.json(launchService.remove({ launchId: req.params.id, actor: req.actor }));
    } catch (err) { next(err); }
  });

  //POST /launches/:id/transitions — the only gate for a status change.
  router.post('/:id/transitions', (req, res, next) => {
    try {
      const launch = launchService.transition({
        launchId: req.params.id,
        action: req.body.action,
        comment: req.body.comment,
        actor: req.actor,
      });
      res.json(toDetailDTO(launch));
    } catch (err) { next(err); }
  });

  router.get('/:id/history', (req, res, next) => {
    try {
      res.json({ data: launchService.history(req.params.id).map(toHistoryDTO) });
    } catch (err) { next(err); }
  });

  return router;
}
