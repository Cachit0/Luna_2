import { STATUS_LABELS } from '../../shared/schemas.js';
import { formatDateTime } from '../lib/dates.js';
import { Avatar } from './StatusBadge.jsx';

const VERBOS = {
  create: 'created the launch',
  submit: 'submitted it for review',
  approve: 'approved it',
  reject: 'rejected it',
  publish: 'published it',
};

export function HistoryTimeline({ history }) {
  if (!history?.length) return <p className="small muted">No activity yet.</p>;

  return (
    <ol className="timeline" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {history.map((entrada, indice) => (
        <li key={entrada.id} className="timeline__item">
          <div className="timeline__rail" aria-hidden="true">
            <span className="timeline__dot" />
            {indice < history.length - 1 && <span className="timeline__line" />}
          </div>

          <div>
            <div className="row row--wrap" style={{ gap: 6 }}>
              <Avatar user={entrada.actor} size={18} />
              <strong style={{ fontSize: 13 }}>{entrada.actor.name}</strong>
              <span className="small muted">
                {VERBOS[entrada.action] ?? `moved it to ${STATUS_LABELS[entrada.to_status]}`}
              </span>
            </div>

            <div className="small faint">
              {formatDateTime(entrada.created_at)}
              {entrada.from_status && (
                <> · {STATUS_LABELS[entrada.from_status]} → {STATUS_LABELS[entrada.to_status]}</>
              )}
            </div>

            {entrada.comment && <p className="timeline__comment">{entrada.comment}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
