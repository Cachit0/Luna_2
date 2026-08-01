import { randomUUID } from 'node:crypto';
import { httpError } from './httpError.js';
import { createGuards } from './domain/guards.js';
import { EDITABLE_STATUSES, TRANSITIONS, availableTransitions } from './domain/stateMachine.js';

const SELECT_BASE = `
  SELECT l.*,
         u.name AS owner_name, u.avatar_color AS owner_color, u.role AS owner_role,
         m.name AS market_name,
         (SELECT COUNT(*) FROM assets a WHERE a.launch_id = l.id) AS asset_count
    FROM launches l
    JOIN users   u ON u.id   = l.owner_id
    JOIN markets m ON m.code = l.market
`;

export function createLaunchService(db) {
  const guards = createGuards(db);

  function findLaunch(id) {
    const launch = db.prepare(`${SELECT_BASE} WHERE l.id = ?`).get(id);
    if (!launch) throw httpError(404, 'LAUNCH_NOT_FOUND', 'That launch does not exist or was deleted.');
    return launch;
  }

  /*Reason an actor cannot edit, or `null` if they can. Editing and transitioning are different 
  permissions: an approver can fix someone else's draft, but can't submit it for review on their behalf.
   */
  function canEdit(launch, actor) {
    if (!EDITABLE_STATUSES.includes(launch.status)) {
      return `A launch in ${launch.status} status no longer accepts changes.`;
    }
    if (launch.owner_id !== actor.id && actor.role !== 'APPROVER') {
      return 'Only whoever created it, or an approver, can edit it.';
    }
    return null;
  }

  function assertCanEdit(launch, actor) {
    const reason = canEdit(launch, actor);
    if (reason) throw httpError(403, 'EDIT_FORBIDDEN', reason);
  }

  function detail(launchId, actor) {
    const launch = findLaunch(launchId);
    return {
      ...launch,
      assets: db.prepare('SELECT * FROM assets WHERE launch_id = ? ORDER BY created_at, id').all(launchId),
      history: db.prepare(`
        SELECT h.*, u.name AS actor_name, u.avatar_color AS actor_color, u.role AS actor_role
          FROM status_history h JOIN users u ON u.id = h.actor_id
         WHERE h.launch_id = ? ORDER BY h.id DESC
      `).all(launchId),
      available_transitions: availableTransitions(launch, actor, guards),
      can_edit: canEdit(launch, actor) === null,
      edit_blocked_reason: canEdit(launch, actor),
    };
  }

  //Filtered list: one value per filter, no pagination.
  function list({ q, status, market, from, to, ownerId } = {}) {
    const where = ['1 = 1'];
    const params = {};

    if (q) { where.push('(l.name LIKE @q)'); params.q = `%${q}%`; }
    if (status) { where.push('l.status = @status'); params.status = status; }
    if (market) { where.push('l.market = @market'); params.market = market; }
    if (from) { where.push('l.launch_date >= @from'); params.from = from; }
    if (to) { where.push('l.launch_date <= @to'); params.to = to; }
    if (ownerId) { where.push('l.owner_id = @ownerId'); params.ownerId = ownerId; }

    const rows = db.prepare(`${SELECT_BASE} WHERE ${where.join(' AND ')} ORDER BY l.launch_date ASC, l.id`).all(params);

    const counts = { DRAFT: 0, IN_REVIEW: 0, APPROVED: 0, PUBLISHED: 0 };
    for (const row of db.prepare('SELECT status, COUNT(*) AS total FROM launches GROUP BY status').all()) {
      counts[row.status] = row.total;
    }

    return { rows, total: rows.length, countsByStatus: counts };
  }

  function create({ data, actor }) {
    // Basic roles: creating is a CREATOR privilege. An APPROVER only
    // approves/rejects/publishes other people's work — never owns a launch.
    if (actor.role !== 'CREATOR') {
      throw httpError(403, 'ROLE_NOT_ALLOWED', 'Only a creator can create launches.');
    }
    if (!data.name || data.name.trim().length < 3) {
      throw httpError(422, 'LAUNCH_INCOMPLETE', 'The name needs at least 3 characters.');
    }
    if (!data.launch_date) {
      throw httpError(422, 'LAUNCH_INCOMPLETE', 'The launch date is required.');
    }
    if (!data.market || !db.prepare('SELECT 1 FROM markets WHERE code = ?').get(data.market)) {
      throw httpError(400, 'MARKET_NOT_FOUND', `Market ${data.market} does not exist.`);
    }

    const id = randomUUID();
    db.prepare(`
      INSERT INTO launches (id, name, description, launch_date, market, status, owner_id)
      VALUES (@id, @name, @description, @launch_date, @market, 'DRAFT', @owner_id)
    `).run({
      id,
      name: data.name.trim(),
      description: data.description?.trim() || null,
      launch_date: data.launch_date,
      market: data.market,
      owner_id: actor.id,
    });

    db.prepare(`
      INSERT INTO status_history (launch_id, from_status, to_status, action, actor_id, comment)
      VALUES (@launch_id, NULL, 'DRAFT', 'create', @actor_id, NULL)
    `).run({ launch_id: id, actor_id: actor.id });

    return detail(id, actor);
  }

  function update({ launchId, data, actor }) {
    const launch = findLaunch(launchId);
    assertCanEdit(launch, actor);

    if (data.market && !db.prepare('SELECT 1 FROM markets WHERE code = ?').get(data.market)) {
      throw httpError(400, 'MARKET_NOT_FOUND', `Market ${data.market} does not exist.`);
    }

    db.prepare(`
      UPDATE launches
         SET name        = COALESCE(@name, name),
             description = COALESCE(@description, description),
             launch_date = COALESCE(@launch_date, launch_date),
             market      = COALESCE(@market, market),
             updated_at  = datetime('now')
       WHERE id = @id
    `).run({
      id: launchId,
      name: data.name?.trim() ?? null,
      description: data.description?.trim() ?? null,
      launch_date: data.launch_date ?? null,
      market: data.market ?? null,
    });

    return detail(launchId, actor);
  }

  function remove({ launchId, actor }) {
    const launch = findLaunch(launchId);

    // Deleting is only allowed in draft: from review onward, other people are waiting on the launch and the history is no longer disposable.
    if (launch.status !== 'DRAFT') {
      throw httpError(403, 'DELETE_FORBIDDEN', `A launch in ${launch.status} status can't be deleted.`);
    }
    if (launch.owner_id !== actor.id && actor.role !== 'APPROVER') {
      throw httpError(403, 'DELETE_FORBIDDEN', 'Only whoever created it, or an approver, can delete it.');
    }

    db.prepare('DELETE FROM launches WHERE id = ?').run(launchId);
    return { id: launchId, deleted: true };
  }

  function addAsset({ launchId, data, actor }) {
    const launch = findLaunch(launchId);
    assertCanEdit(launch, actor);

    if (!data.type || !data.name?.trim() || !data.url?.trim()) {
      throw httpError(422, 'ASSET_INCOMPLETE', 'The asset needs a type, a name, and a URL.');
    }

    db.prepare(`
      INSERT INTO assets (id, launch_id, type, url, name) VALUES (@id, @launch_id, @type, @url, @name)
    `).run({ id: randomUUID(), launch_id: launchId, type: data.type, url: data.url.trim(), name: data.name.trim() });

    return detail(launchId, actor);
  }

  function removeAsset({ launchId, assetId, actor }) {
    const launch = findLaunch(launchId);
    assertCanEdit(launch, actor);

    const { changes } = db.prepare('DELETE FROM assets WHERE id = ? AND launch_id = ?').run(assetId, launchId);
    if (changes === 0) throw httpError(404, 'ASSET_NOT_FOUND', 'That asset does not exist on this launch.');

    return detail(launchId, actor);
  }

  /*Executes a transition, in a single transaction: validating, updating `launches.status`, and recording the fact in
  `status_history` happen together or not at all. It's impossible for the status to advance without a record of who moved it and when.
   */
  const transition = db.transaction(({ launchId, action, actor, comment }) => {
    const launch = findLaunch(launchId);
    const rule = TRANSITIONS[action];

    if (!rule) {
      throw httpError(400, 'UNKNOWN_ACTION', `Action "${action}" does not exist in the flow.`);
    }

    // Deliberate order: status first (409, the launch changed under your feet), then role (403, you're never going to be able to), then guards(422, you could if you fix something).
    if (!rule.from.includes(launch.status)) {
      throw httpError(409, 'INVALID_TRANSITION', `Can't "${rule.label.toLowerCase()}" a launch in ${launch.status} status.`);
    }
    if (!rule.roles.includes(actor.role)) {
      throw httpError(403, 'ROLE_NOT_ALLOWED', 'Your role does not allow this action.');
    }
    if (rule.ownerOnly && launch.owner_id !== actor.id) {
      throw httpError(403, 'NOT_OWNER', 'Only whoever created the launch can submit it for review.');
    }
    if (rule.requiresComment && !comment?.trim()) {
      throw httpError(400, 'COMMENT_REQUIRED', 'Explain the reason for the rejection: whoever receives it needs to know what to fix.');
    }
    for (const name of rule.guards ?? []) {
      const reason = guards[name](launch, actor);
      if (reason) throw httpError(422, 'GUARD_FAILED', reason);
    }

    db.prepare(`UPDATE launches SET status = @status, updated_at = datetime('now') WHERE id = @id`)
      .run({ id: launchId, status: rule.to });

    db.prepare(`
      INSERT INTO status_history (launch_id, from_status, to_status, action, actor_id, comment)
      VALUES (@launch_id, @from_status, @to_status, @action, @actor_id, @comment)
    `).run({
      launch_id: launchId,
      from_status: launch.status,
      to_status: rule.to,
      action,
      actor_id: actor.id,
      comment: comment?.trim() || null,
    });

    return detail(launchId, actor);
  });

  return {
    detail,
    list,
    create,
    update,
    remove,
    addAsset,
    removeAsset,
    transition,

    assertEditable(launchId, actor) {
      assertCanEdit(findLaunch(launchId), actor);
    },

    history(launchId) {
      findLaunch(launchId);
      return db.prepare(`
        SELECT h.*, u.name AS actor_name, u.avatar_color AS actor_color, u.role AS actor_role
          FROM status_history h JOIN users u ON u.id = h.actor_id
         WHERE h.launch_id = ? ORDER BY h.id DESC
      `).all(launchId);
    },

    calendar({ from, to, market, status }) {
      const where = ['l.launch_date >= @from', 'l.launch_date <= @to'];
      const params = { from, to };
      if (market) { where.push('l.market = @market'); params.market = market; }
      if (status) { where.push('l.status = @status'); params.status = status; }
      return db.prepare(`${SELECT_BASE} WHERE ${where.join(' AND ')} ORDER BY l.launch_date, l.name`).all(params);
    },

    listUsers: () => db.prepare('SELECT * FROM users ORDER BY role DESC, name').all(),
    findUser: (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id),
    listMarkets: () => db.prepare('SELECT * FROM markets ORDER BY code').all(),
    stats: () => list().countsByStatus,
  };
}
