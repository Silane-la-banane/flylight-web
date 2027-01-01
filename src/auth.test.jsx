import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiMock = vi.fn();
vi.mock('./api.js', () => ({
  api: (...args) => apiMock(...args),
  getToken: () => sessionStorage.getItem('token'),
  setToken: (value) => value ? sessionStorage.setItem('token', value) : sessionStorage.removeItem('token'),
  onAuthExpired: () => () => {},
}));

import { AuthProvider, useAuth } from './auth.jsx';

function Probe() {
  const { role, notice } = useAuth();
  return <><p>{role || 'aucun-role'}</p>{notice && <p>{notice}</p>}</>;
}

beforeEach(() => {
  sessionStorage.clear();
  apiMock.mockReset();
});

describe('auth', () => {
  it('déconnecte un compte sans rattachement compagnie ou aéroport', async () => {
    sessionStorage.setItem('token', 'traveler');
    apiMock.mockResolvedValueOnce({ ok: true, status: 200, data: { mail: 'voyageur@example.com' } });
    apiMock.mockResolvedValueOnce({ ok: true, status: 200, data: null });
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(screen.getByText('aucun-role')).toBeInTheDocument());
    await waitFor(() => expect(apiMock).toHaveBeenCalledWith('/logout'));
  });

  it('déduit correctement les rôles compagnie et aéroport', async () => {
    sessionStorage.setItem('token', 'company');
    apiMock.mockResolvedValueOnce({ ok: true, status: 200, data: { nom_compagnie: 'Air Test' } });
    const company = render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(screen.getByText('compagnie')).toBeInTheDocument());
    company.unmount();

    sessionStorage.setItem('token', 'airport');
    apiMock.mockResolvedValueOnce({ ok: true, status: 200, data: { iata_aeroport: 'CDG' } });
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(screen.getByText('aeroport')).toBeInTheDocument());
  });
});
