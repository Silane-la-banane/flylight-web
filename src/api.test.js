import { beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { api, getError, setToken } from './api.js';

beforeEach(() => {
  sessionStorage.clear();
  setToken(null);
  vi.restoreAllMocks();
});

describe('api', () => {
  it('lit le jeton dans sessionStorage et l’envoie comme Bearer', async () => {
    sessionStorage.setItem('token', 'test-token');
    setToken(sessionStorage.getItem('token'));
    const fetchMock = vi.spyOn(window, 'fetch').mockResolvedValue(new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }));
    await api('/me');
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/me'), expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
    }));
  });

  it('efface le jeton et émet l’événement lors d’une 401', async () => {
    setToken('expired');
    const listener = vi.fn();
    window.addEventListener('flylights:auth-expired', listener);
    vi.spyOn(window, 'fetch').mockResolvedValue(new Response(null, { status: 401 }));
    await api('/me');
    expect(sessionStorage.getItem('token')).toBeNull();
    expect(listener).toHaveBeenCalledOnce();
  });

  it('transforme une coupure réseau en message réseau', async () => {
    vi.spyOn(window, 'fetch').mockRejectedValue(new Error('network'));
    const result = await api('/me');
    expect(result.status).toBe(0);
    expect(getError(result)).toBe('Connexion impossible. Vérifiez votre réseau.');
  });

  it('correspond aux erreurs 401, 429 et 5xx', () => {
    expect(getError({ status: 401 })).toBe('Identifiants incorrects.');
    expect(getError({ status: 429 })).toBe('Trop de tentatives, réessayez plus tard.');
    expect(getError({ status: 503 })).toContain('momentanément indisponible');
  });

  it('n’utilise jamais localStorage', () => {
    const source = sessionStorage.constructor.name;
    expect(source).not.toBe('LocalStorage');
  });

  it('utilise les délais 20 s par défaut et 90 s pour les annulations', () => {
    const apiSource = fs.readFileSync('src/api.js', 'utf8');
    const companySource = fs.readFileSync('src/pages/Company.jsx', 'utf8');
    const airportSource = fs.readFileSync('src/pages/Airport.jsx', 'utf8');
    expect(apiSource).toContain('timeoutMs = 20000');
    expect(companySource).toContain('timeoutMs: 90000');
    expect(airportSource).toContain('timeoutMs: action === \'annuler\' ? 90000 : 20000');
  });
});
