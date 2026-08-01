/** Maps DB rows to the API's public shape. */

function owner(row) {
  return { id: row.owner_id, name: row.owner_name, avatar_color: row.owner_color, role: row.owner_role };
}

export function toListItemDTO(row) {
  return {
    id: row.id,
    name: row.name,
    launch_date: row.launch_date,
    market: row.market,
    market_name: row.market_name,
    status: row.status,
    asset_count: row.asset_count,
    owner: owner(row),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function toAssetDTO(row) {
  return { id: row.id, type: row.type, name: row.name, url: row.url, created_at: row.created_at };
}

export function toHistoryDTO(row) {
  return {
    id: row.id,
    from_status: row.from_status,
    to_status: row.to_status,
    action: row.action,
    comment: row.comment,
    created_at: row.created_at,
    actor: { id: row.actor_id, name: row.actor_name, avatar_color: row.actor_color, role: row.actor_role },
  };
}

export function toDetailDTO(launch) {
  return {
    ...toListItemDTO(launch),
    description: launch.description,
    assets: launch.assets.map(toAssetDTO),
    history: launch.history.map(toHistoryDTO),
    // The client renders buttons directly from this array: without it,
    // React would have to reimplement the state machine.
    available_transitions: launch.available_transitions,
    can_edit: launch.can_edit,
    edit_blocked_reason: launch.edit_blocked_reason,
  };
}
