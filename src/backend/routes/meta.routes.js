import { Router } from 'express';
import { STATUS_LABELS } from '../../shared/schemas.js';
import { TRANSITIONS } from '../domain/stateMachine.js';

export function createMetaRouter({ launchService }) {
  const router = Router();

  //GET /session — available users and the current actor; feeds the header selector
  router.get('/session', (req, res) => {
    res.json({
      actor: req.actor,
      users: launchService.listUsers().map((u) => ({ id: u.id, name: u.name, role: u.role, avatar_color: u.avatar_color })),
    });
  });

  router.get('/markets', (_req, res) => {
    res.json({ data: launchService.listMarkets() });
  });

  router.get('/stats', (_req, res) => {
    res.json({ counts_by_status: launchService.stats() });
  });

  /** GET /workflow — the state machine, exposed as data so the client doesn't duplicate it. */
  router.get('/workflow', (_req, res) => {
    res.json({
      statuses: Object.entries(STATUS_LABELS).map(([code, label]) => ({ code, label })),
      transitions: Object.entries(TRANSITIONS).map(([action, rule]) => ({
        action, label: rule.label, from: rule.from, to: rule.to, roles: rule.roles,
        requires_comment: Boolean(rule.requiresComment), owner_only: Boolean(rule.ownerOnly), guards: rule.guards ?? [],
      })),
    });
  });

  return router;
}
