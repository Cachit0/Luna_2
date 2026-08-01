import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import { getCurrentUserId, setCurrentUserId } from '../api/client.js';

const SessionContext = createContext(null);
const STORAGE_KEY = 'reto2.userId';
const DEFAULT_USER = 'u-maps';

export function SessionProvider({ children }) {
  const [userId, setUserId] = useState(
    () => localStorage.getItem(STORAGE_KEY) ?? DEFAULT_USER,
  );

  // The HTTP client needs the id BEFORE any fetch fires.
  if (getCurrentUserId() !== userId) setCurrentUserId(userId);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, userId);
  }, [userId]);

  const switchUser = useCallback((nextId) => {
    setCurrentUserId(nextId);
    setUserId(nextId);
  }, []);

  const value = useMemo(() => ({ userId, switchUser }), [userId, switchUser]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionUser() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSessionUser must be used inside <SessionProvider>');
  return context;
}
