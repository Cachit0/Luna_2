import {
  addMonths, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, subMonths,
} from 'date-fns';
import { enUS } from 'date-fns/locale';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { STATUS_LABELS } from '../../shared/schemas.js';
import { api } from '../api/client.js';
import { useCalendar } from '../api/hooks.js';
import { CalendarGrid } from '../components/CalendarGrid.jsx';
import { FilterBar } from '../components/FilterBar.jsx';
import { LaunchForm } from '../components/LaunchForm.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { EmptyState, ErrorBanner, Skeleton } from '../components/ui/States.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { useFilters } from '../context/FiltersContext.jsx';
import { formatDate, relativeDays } from '../lib/dates.js';

export function CalendarView() {
  const navigate = useNavigate();
  const toast = useToast();
  const { filters } = useFilters();

  const [mes, setMes] = useState(() => startOfMonth(new Date()));
  const [modo, setModo] = useState('month');
  const [fechaNueva, setFechaNueva] = useState(null);
  const [creando, setCreando] = useState(false);

  // The range covers full weeks: the monthly grid shows days from neighboring months, and their launches need to come along too.
  const rango = useMemo(() => ({
    from: format(startOfWeek(startOfMonth(mes), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
    to: format(endOfWeek(endOfMonth(mes), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
    market: filters.market || undefined,
    status: filters.status || undefined,
  }), [mes, filters.market, filters.status]);

  const { data, loading, error, reload } = useCalendar(rango);

  const proximos = useMemo(() => (data?.data ?? [])
    .filter((launch) => launch.launch_date >= format(new Date(), 'yyyy-MM-dd'))
    .slice(0, 8), [data]);

  /** Groups by market for timeline mode. */
  const porMercado = useMemo(() => {
    const grupos = {};
    for (const launch of data?.data ?? []) (grupos[launch.market] ??= []).push(launch);
    return grupos;
  }, [data]);

  const diasDelMes = endOfMonth(mes).getDate();

  const crear = async (valores) => {
    setCreando(true);
    try {
      await api.createLaunch(valores);
      toast.success(`"${valores.name}" created as a draft.`);
      setFechaNueva(null);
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
        <div className="row">
          <button type="button" className="btn btn--sm" onClick={() => setMes(subMonths(mes, 1))} aria-label="Previous month">‹</button>
          <h1 style={{ fontSize: 18, minWidth: 170, textAlign: 'center' }}>
            {format(mes, 'MMMM yyyy', { locale: enUS })}
          </h1>
          <button type="button" className="btn btn--sm" onClick={() => setMes(addMonths(mes, 1))} aria-label="Next month">›</button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setMes(startOfMonth(new Date()))}>
            Today
          </button>
        </div>

        <div className="tabs" style={{ border: 'none' }} role="tablist" aria-label="View mode">
          <button type="button" role="tab" className="tab" aria-selected={modo === 'month'} onClick={() => setModo('month')}>
            Month
          </button>
          <button type="button" role="tab" className="tab" aria-selected={modo === 'timeline'} onClick={() => setModo('timeline')}>
            Timeline
          </button>
        </div>
      </div>

      <div className="card stack">
        {/* Same FiltersContext as the list: filtering here shows up there too. */}
        <FilterBar showStatusSelect showDates={false} />

        {error && <ErrorBanner error={error} onRetry={reload} />}
        {loading && <Skeleton rows={6} />}

        {!loading && !error && modo === 'month' && (
          <CalendarGrid
            month={mes}
            byDay={data.by_day}
            onSelectDay={(fecha) => setFechaNueva(fecha)}
            onSelectLaunch={(id) => navigate(`/launches/${id}`)}
          />
        )}

        {!loading && !error && modo === 'timeline' && (
          <div className="timeline-bars">
            {Object.keys(porMercado).length === 0 && (
              <EmptyState icon="📅" title="Nothing scheduled this month" />
            )}

            {Object.entries(porMercado).map(([mercado, lanzamientos]) => (
              <div key={mercado} className="stack stack--tight">
                <p className="section-title">{mercado} · {lanzamientos.length}</p>
                <div className="timeline-bars__track">
                  {lanzamientos.map((launch) => {
                    const dia = Number(launch.launch_date.slice(8, 10));
                    // Only the ones in the visible month are positioned;
                    // neighboring weeks' launches would fall outside the scale.
                    if (launch.launch_date.slice(0, 7) !== format(mes, 'yyyy-MM')) return null;

                    return (
                      <button
                        key={launch.id}
                        type="button"
                        className={`timeline-bars__mark chip--${launch.status}`}
                        style={{ left: `${((dia - 0.5) / diasDelMes) * 100}%` }}
                        title={`${launch.name} · ${formatDate(launch.launch_date)}`}
                        onClick={() => navigate(`/launches/${launch.id}`)}
                      >
                        {launch.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card stack">
        <p className="section-title">Upcoming launches</p>

        {proximos.length === 0 && <p className="small muted">Nothing planned in the visible range.</p>}

        {proximos.map((launch) => (
          <button
            key={launch.id}
            type="button"
            className="row row--between"
            style={{ background: 'none', border: 'none', padding: '6px 0', cursor: 'pointer', textAlign: 'left', width: '100%' }}
            onClick={() => navigate(`/launches/${launch.id}`)}
          >
            <span className="row" style={{ gap: 8, minWidth: 0 }}>
              <StatusBadge status={launch.status} />
              <span style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {launch.name}
              </span>
            </span>
            <span className="small faint nowrap">
              {formatDate(launch.launch_date)} · {relativeDays(launch.launch_date)}
            </span>
          </button>
        ))}
      </div>

      <p className="small faint">
        Statuses: {Object.values(STATUS_LABELS).join(' · ')}. Click an empty day to create a
        launch with that date.
      </p>

      {fechaNueva && (
        <LaunchForm
          defaultDate={fechaNueva}
          isPending={creando}
          onClose={() => setFechaNueva(null)}
          onSubmit={crear}
        />
      )}
    </div>
  );
}
