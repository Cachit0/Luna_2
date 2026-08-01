import { Router } from 'express';
import { httpError } from '../httpError.js';
import { toListItemDTO } from './presenters.js';

export function createCalendarRouter({ launchService }) {
  const router = Router();

  //GET /calendar?from=&to= — launches in the range, grouped by day.
  router.get('/', (req, res, next) => {
    try {
      const { from, to, market, status } = req.query;
      if (!from || !to) throw httpError(400, 'RANGE_REQUIRED', 'Provide from and to (YYYY-MM-DD).');

      const rows = launchService.calendar({ from, to, market, status });
      const byDay = {};
      for (const row of rows) (byDay[row.launch_date] ??= []).push(toListItemDTO(row));

      res.json({ range: { from, to }, total: rows.length, by_day: byDay, data: rows.map(toListItemDTO) });
    } catch (err) { next(err); }
  });

  return router;
}
