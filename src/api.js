const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://api.flylights.space').replace(/\/$/, '');
const AUTH_EVENT = 'flylights:auth-expired';

let token = sessionStorage.getItem('token');

export function setToken(value) {
  token = value || null;
  if (token) sessionStorage.setItem('token', token);
  else sessionStorage.removeItem('token');
}

export function getToken() {
  return token;
}

export async function api(path, { method = 'GET', body, auth = true, timeoutMs = 20000 } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      cache: 'no-store',
      signal: controller.signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = response.status === 204 ? null : await response.json().catch(() => null);

    if (response.status === 401 && auth) {
      setToken(null);
      window.dispatchEvent(new Event(AUTH_EVENT));
    }

    return { ok: response.ok, status: response.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      data: { erreur: 'Connexion impossible. Vérifiez votre réseau.' },
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

export function onAuthExpired(callback) {
  window.addEventListener(AUTH_EVENT, callback);
  return () => window.removeEventListener(AUTH_EVENT, callback);
}

export function getError(result, fallback = 'Une erreur est survenue. Réessayez.') {
  if (result.status === 0) return result.data?.erreur || fallback;
  if (result.status === 401) return 'Identifiants incorrects.';
  if (result.status === 429) return 'Trop de tentatives, réessayez plus tard.';
  if (result.status >= 500) return 'Service momentanément indisponible. Réessayez plus tard.';
  return result.data?.erreur || fallback;
}
