import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, onAuthExpired, setToken } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sessionToken, setSessionToken] = useState(getToken());
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(getToken() ? 'loading' : 'anonymous');
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState(0);

  const clearSession = useCallback((message = '') => {
    setToken(null);
    setSessionToken(null);
    setUser(null);
    setStatus('anonymous');
    if (message) setNotice(message);
  }, []);

  useEffect(() => onAuthExpired(() => {
    clearSession('Votre session a expiré, reconnectez-vous.');
  }), [clearSession]);

  useEffect(() => {
    if (!sessionToken) {
      setStatus('anonymous');
      setUser(null);
      return undefined;
    }

    let active = true;
    setStatus('loading');
    api('/me').then(async (result) => {
      if (!active) return;
      if (!result.ok) {
        setUser(null);
        setStatus(result.status === 401 ? 'anonymous' : 'unavailable');
        return;
      }

      const currentUser = result.data;
      if (!currentUser?.nom_compagnie && !currentUser?.iata_aeroport) {
        await api('/logout');
        if (active) clearSession('Cet espace est réservé aux employés de compagnie et d’aéroport. Les voyageurs utilisent l’application mobile.');
        return;
      }

      setUser(currentUser);
      setStatus('authenticated');
    });

    return () => { active = false; };
  }, [sessionToken, attempt, clearSession]);

  const startSession = useCallback((value) => {
    setToken(value);
    setSessionToken(value);
    setNotice('');
  }, []);

  const updateUser = useCallback((value) => setUser(value), []);
  const retrySession = useCallback(() => {
    setStatus('loading');
    setAttempt((current) => current + 1);
  }, []);

  const value = useMemo(() => ({
    user,
    status,
    notice,
    setNotice,
    startSession,
    clearSession,
    updateUser,
    retrySession,
    role: user?.nom_compagnie ? 'compagnie' : user?.iata_aeroport ? 'aeroport' : null,
  }), [user, status, notice, startSession, clearSession, updateUser, retrySession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth doit être utilisé dans AuthProvider.');
  return context;
}
