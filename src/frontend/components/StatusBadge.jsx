import { STATUS_LABELS } from '../../shared/schemas.js';

//Statuses are distinguished by color AND symbol. Never color alone: a table that relies only on color is unreadable for colorblind users.
const MARKS = {
  DRAFT: '○',
  IN_REVIEW: '◐',
  APPROVED: '●',
  PUBLISHED: '✦',
};

export function StatusBadge({ status }) {
  return (
    <span className={`badge badge--${status}`}>
      <span aria-hidden="true">{MARKS[status]}</span>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function Avatar({ user, size = 22 }) {
  if (!user) return null;
  const iniciales = user.name.split(' ').map((parte) => parte[0]).slice(0, 2).join('').toUpperCase();

  return (
    <span
      className="avatar"
      style={{ background: user.avatar_color, width: size, height: size, fontSize: size * 0.42 }}
      title={user.name}
      aria-hidden="true"
    >
      {iniciales}
    </span>
  );
}
