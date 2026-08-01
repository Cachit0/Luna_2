import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LAUNCH_STATUSES, STATUS_LABELS } from '../../shared/schemas.js';
import { api } from '../api/client.js';
import { useLaunches } from '../api/hooks.js';
import { FilterBar } from '../components/FilterBar.jsx';
import { LaunchForm } from '../components/LaunchForm.jsx';
import { LaunchTable } from '../components/LaunchTable.jsx';
import { EmptyState, ErrorBanner, Skeleton } from '../components/ui/States.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { useFilters } from '../context/FiltersContext.jsx';

export function ListView() {
  const { filters, setFilters, activeCount, clear } = useFilters();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [formAbierto, setFormAbierto] = useState(searchParams.get('new') === '1');
  const [creando, setCreando] = useState(false);

  const { data, loading, error, reload } = useLaunches(filters);

  const contadores = data?.meta?.counts_by_status ?? {};
  const totalGlobal = Object.values(contadores).reduce((a, b) => a + b, 0);

  const abrirFormulario = () => {
    setFormAbierto(true);
    setSearchParams((previos) => {
      const next = new URLSearchParams(previos);
      next.set('new', '1');
      return next;
    }, { replace: true });
  };

  const cerrarFormulario = () => {
    setFormAbierto(false);
    setSearchParams((previos) => {
      const next = new URLSearchParams(previos);
      next.delete('new');
      return next;
    }, { replace: true });
  };

  const crear = async (valores) => {
    setCreando(true);
    try {
      await api.createLaunch(valores);
      toast.success(`"${valores.name}" created as a draft.`);
      cerrarFormulario();
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreando(false);
    }
  };

  return (
    <div className="page">
      <div className="row row--between row--wrap">
        <div>
          <h1 style={{ fontSize: 20 }}>Launches</h1>
          <p className="small muted">{data ? `${data.meta.total} of ${totalGlobal}` : '—'}</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={abrirFormulario}>
          + New launch
        </button>
      </div>

      <div className="card stack">
        <FilterBar />

        {/* The tabs are fed by counts_by_status, which travels in the same
            response as the list: no second request per counter. */}
        <div className="tabs" role="tablist" aria-label="Filter by status">
          <button
            type="button"
            role="tab"
            className="tab"
            aria-selected={filters.status === ''}
            onClick={() => setFilters({ status: '' })}
          >
            All <span className="count-pill">{totalGlobal}</span>
          </button>

          {LAUNCH_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              role="tab"
              className="tab"
              aria-selected={filters.status === status}
              onClick={() => setFilters({ status })}
            >
              {STATUS_LABELS[status]} <span className="count-pill">{contadores[status] ?? 0}</span>
            </button>
          ))}
        </div>

        {error && <ErrorBanner error={error} onRetry={reload} />}

        {loading && <Skeleton rows={6} />}

        {!loading && !error && data.data.length === 0 && (
          <EmptyState
            icon={activeCount > 0 ? '🔍' : '🚀'}
            title={activeCount > 0 ? 'No launch matches' : 'No launches yet'}
            hint={activeCount > 0
              ? 'Try loosening the active filters.'
              : 'Create the first one to start planning the season.'}
            action={activeCount > 0
              ? <button type="button" className="btn btn--sm" onClick={clear}>Clear filters</button>
              : <button type="button" className="btn btn--primary btn--sm" onClick={abrirFormulario}>Create launch</button>}
          />
        )}

        {!loading && !error && data.data.length > 0 && <LaunchTable launches={data.data} />}
      </div>

      {formAbierto && (
        <LaunchForm
          defaultDate={searchParams.get('date') ?? undefined}
          isPending={creando}
          onClose={cerrarFormulario}
          onSubmit={crear}
        />
      )}
    </div>
  );
}
