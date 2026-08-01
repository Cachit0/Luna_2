import { useEffect, useState } from 'react';
import { LAUNCH_STATUSES, STATUS_LABELS } from '../../shared/schemas.js';
import { useMarkets, useSession } from '../api/hooks.js';
import { useFilters } from '../context/FiltersContext.jsx';

//Filter bar. Always writes to the URL through `FiltersContext`, so the calendar sees the same filters as the list without extra syncing.
export function FilterBar({ showStatusSelect = false, showDates = true }) {
  const { filters, setFilters, clear, activeCount } = useFilters();
  const { data: markets } = useMarkets();
  const { data: session } = useSession();

  // Search is kept local and flushed to the URL with a delay: without this, every keystroke would create a history entry and a request.
  const [texto, setTexto] = useState(filters.q);

  useEffect(() => { setTexto(filters.q); }, [filters.q]);

  useEffect(() => {
    if (texto === filters.q) return undefined;
    const id = setTimeout(() => setFilters({ q: texto }), 300);
    return () => clearTimeout(id);
  }, [texto, filters.q, setFilters]);

  return (
    <div className="row row--wrap" style={{ gap: 8 }}>
      <input
        className="input"
        type="search"
        value={texto}
        onChange={(event) => setTexto(event.target.value)}
        placeholder="Search by name or description…"
        aria-label="Search launches"
        style={{ flex: '1 1 220px', minWidth: 180 }}
      />

      <select
        className="select"
        value={filters.market}
        onChange={(event) => setFilters({ market: event.target.value })}
        aria-label="Filter by market"
        style={{ width: 'auto' }}
      >
        <option value="">All markets</option>
        {(markets?.data ?? []).map((market) => (
          <option key={market.code} value={market.code}>{market.name}</option>
        ))}
      </select>

      {showStatusSelect && (
        <select
          className="select"
          value={filters.status}
          onChange={(event) => setFilters({ status: event.target.value })}
          aria-label="Filter by status"
          style={{ width: 'auto' }}
        >
          <option value="">All statuses</option>
          {LAUNCH_STATUSES.map((status) => (
            <option key={status} value={status}>{STATUS_LABELS[status]}</option>
          ))}
        </select>
      )}

      <select
        className="select"
        value={filters.owner_id}
        onChange={(event) => setFilters({ owner_id: event.target.value })}
        aria-label="Filter by owner"
        style={{ width: 'auto' }}
      >
        <option value="">Any owner</option>
        {(session?.users ?? []).map((user) => (
          <option key={user.id} value={user.id}>{user.name}</option>
        ))}
      </select>

      {showDates && (
        <>
          <input
            className="input"
            type="date"
            value={filters.from}
            onChange={(event) => setFilters({ from: event.target.value })}
            aria-label="From"
            style={{ width: 'auto' }}
          />
          <input
            className="input"
            type="date"
            value={filters.to}
            onChange={(event) => setFilters({ to: event.target.value })}
            aria-label="To"
            style={{ width: 'auto' }}
          />
        </>
      )}

      {activeCount > 0 && (
        <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>
          Clear ({activeCount})
        </button>
      )}
    </div>
  );
}
