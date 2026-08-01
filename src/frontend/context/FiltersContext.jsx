import { createContext, useContext, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

const FiltersContext = createContext(null);

//Filters shared between the list and calendar views, with the URL as the source of truth.
export function FiltersProvider({ children }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const value = useMemo(() => {
    const filters = {
      q: searchParams.get('q') ?? '',
      status: searchParams.get('status') ?? '',
      market: searchParams.get('market') ?? '',
      from: searchParams.get('from') ?? '',
      to: searchParams.get('to') ?? '',
      owner_id: searchParams.get('owner_id') ?? '',
    };

    const setFilters = (patch) => {
      setSearchParams((previos) => {
        const next = new URLSearchParams(previos);
        for (const [key, valor] of Object.entries(patch)) {
          if (!valor) next.delete(key); else next.set(key, valor);
        }
        return next;
      }, { replace: true });
    };

    const clear = () => setSearchParams(new URLSearchParams(), { replace: true });

    const activeCount = Object.values(filters).filter(Boolean).length;

    return { filters, setFilters, clear, activeCount };
  }, [searchParams, setSearchParams]);

  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>;
}

export function useFilters() {
  const context = useContext(FiltersContext);
  if (!context) throw new Error('useFilters must be used inside <FiltersProvider>');
  return context;
}
