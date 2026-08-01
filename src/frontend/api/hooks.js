import { useCallback, useEffect, useState } from 'react';
import { api } from './client.js';
import { useSessionUser } from '../context/SessionContext.jsx';

/*Hand-rolled data hook: no cache, no cross-invalidation.
 Every view fetches its own data when it mounts or when one of its dependencies changes — the active user's id is always included, so
 switching person in the selector reloads everything without needing a central `resetQueries`
 */
function useApiData(fetchFn, deps) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelado = false;
    setLoading(true);
    fetchFn()
      .then((resultado) => { if (!cancelado) { setData(resultado); setError(null); } })
      .catch((err) => { if (!cancelado) setError(err); })
      .finally(() => { if (!cancelado) setLoading(false); });
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, reload };
}

export function useSession() {
  const { userId } = useSessionUser();
  return useApiData(() => api.session(), [userId]);
}

export function useMarkets() {
  return useApiData(() => api.markets(), []);
}

export function useWorkflow() {
  return useApiData(() => api.workflow(), []);
}

export function useLaunches(filters) {
  const { userId } = useSessionUser();
  return useApiData(() => api.listLaunches(filters), [userId, JSON.stringify(filters)]);
}

export function useLaunch(id) {
  const { userId } = useSessionUser();
  return useApiData(() => api.getLaunch(id), [id, userId]);
}

export function useCalendar(range) {
  const { userId } = useSessionUser();
  return useApiData(() => api.calendar(range), [userId, JSON.stringify(range)]);
}
