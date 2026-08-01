import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { STATUS_LABELS } from '../../shared/schemas.js';
import { api } from '../api/client.js';
import { useLaunch } from '../api/hooks.js';
import { AssetList } from '../components/AssetList.jsx';
import { HistoryTimeline } from '../components/HistoryTimeline.jsx';
import { Avatar, StatusBadge } from '../components/StatusBadge.jsx';
import { StatusStepper } from '../components/StatusStepper.jsx';
import { TransitionActions } from '../components/TransitionActions.jsx';
import { LaunchForm } from '../components/LaunchForm.jsx';
import { ErrorBanner, Skeleton } from '../components/ui/States.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { formatDate, formatDateTime, relativeDays } from '../lib/dates.js';

export function DetailView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: launch, loading, error, reload } = useLaunch(id);
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [borrando, setBorrando] = useState(false);

  if (loading) {
    return <div className="page"><div className="card"><Skeleton rows={8} /></div></div>;
  }

  if (error) {
    return (
      <div className="page">
        <ErrorBanner error={error} onRetry={reload} />
        <Link to="/launches" className="btn btn--sm" style={{ justifySelf: 'start' }}>
          ← Back to list
        </Link>
      </div>
    );
  }

  const guardar = async (valores) => {
    setGuardando(true);
    try {
      await api.updateLaunch(launch.id, valores);
      toast.success('Changes saved.');
      setEditando(false);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const borrar = async () => {
    if (!window.confirm(`Delete "${launch.name}"? Its assets and history will be deleted too.`)) return;
    setBorrando(true);
    try {
      await api.deleteLaunch(launch.id);
      toast.success('Launch deleted.');
      navigate('/launches');
    } catch (err) {
      toast.error(err.message);
      setBorrando(false);
    }
  };

  return (
    <div className="page">
      <div className="row row--between row--wrap">
        <Link to="/launches" className="btn btn--ghost btn--sm">← Back</Link>
        <StatusBadge status={launch.status} />
      </div>

      <div className="detail-grid">
        <div className="stack">
          <div className="card stack">
            <div className="row row--between row--wrap">
              <h1 style={{ fontSize: 20 }}>{launch.name}</h1>

              {launch.can_edit && (
                <div className="row">
                  <button type="button" className="btn btn--sm" onClick={() => setEditando(true)}>
                    Edit
                  </button>
                  {launch.status === 'DRAFT' && (
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      onClick={borrar}
                      disabled={borrando}
                    >
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* The reason editing is blocked comes from the backend: the UI
                doesn't decide, it only shows it. */}
            {!launch.can_edit && launch.edit_blocked_reason && (
              <p className="small muted">🔒 {launch.edit_blocked_reason}</p>
            )}

            <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 16px', margin: 0 }}>
              <dt className="small muted">Date</dt>
              <dd style={{ margin: 0 }}>
                {formatDate(launch.launch_date, "MMMM d, yyyy")}
                <span className="small faint"> · {relativeDays(launch.launch_date)}</span>
              </dd>

              <dt className="small muted">Market</dt>
              <dd style={{ margin: 0 }}>
                <span className="mono">{launch.market}</span> · {launch.market_name}
              </dd>

              <dt className="small muted">Owner</dt>
              <dd style={{ margin: 0 }}>
                <span className="row" style={{ gap: 6 }}>
                  <Avatar user={launch.owner} size={20} />
                  {launch.owner.name}
                </span>
              </dd>

              <dt className="small muted">Created</dt>
              <dd style={{ margin: 0 }} className="small">{formatDateTime(launch.created_at)}</dd>
            </dl>

            {launch.description && (
              <div>
                <p className="section-title">Description</p>
                <p style={{ marginTop: 4 }}>{launch.description}</p>
              </div>
            )}
          </div>

          <div className="card stack">
            <p className="section-title">Assets ({launch.assets.length})</p>
            <AssetList launch={launch} editable={launch.can_edit} onChanged={reload} />
          </div>
        </div>

        <div className="stack">
          <div className="card stack">
            <p className="section-title">Flow</p>
            <StatusStepper status={launch.status} />
            <p className="small muted" style={{ textAlign: 'center' }}>
              {STATUS_LABELS[launch.status]}
            </p>
          </div>

          <div className="card stack">
            <p className="section-title">Actions</p>
            <TransitionActions launch={launch} onChanged={reload} />
          </div>

          <div className="card stack">
            <p className="section-title">History ({launch.history.length})</p>
            <HistoryTimeline history={launch.history} />
          </div>
        </div>
      </div>

      {editando && (
        <LaunchForm
          launch={launch}
          isPending={guardando}
          onClose={() => setEditando(false)}
          onSubmit={guardar}
        />
      )}
    </div>
  );
}
