import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getError } from './api.js';

export const inputClass = 'mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-ink shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:bg-slate-100';
export const primaryButton = 'inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark focus:outline-none focus:ring-4 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-55';
export const secondaryButton = 'inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-brand/10 disabled:cursor-not-allowed disabled:opacity-55';
export const dangerButton = 'inline-flex min-h-11 items-center justify-center rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-800 focus:outline-none focus:ring-4 focus:ring-rose-200 disabled:cursor-not-allowed disabled:opacity-55';

export function Field({ label, id, hint, error, className = '', children, ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">{label}</label>
      {children || <input id={id} className={inputClass} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} {...props} />}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-xs leading-5 text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-rose-700" role="alert">{error}</p>}
    </div>
  );
}

export function Alert({ kind = 'error', children, className = '' }) {
  if (!children) return null;
  const classes = kind === 'success'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
    : kind === 'info'
      ? 'border-sky-200 bg-sky-50 text-sky-900'
      : 'border-rose-200 bg-rose-50 text-rose-900';
  return <div className={`rounded-xl border px-4 py-3 text-sm leading-6 ${classes} ${className}`} role={kind === 'error' ? 'alert' : 'status'} aria-live="polite">{children}</div>;
}

export function Panel({ title, description, actions, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-lg font-bold tracking-tight text-ink">{title}</h2>}
            {description && <p className="mt-1 text-sm leading-6 text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageTitle({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{eyebrow}</p>}
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Loading({ label = 'Chargement…' }) {
  return <div className="flex items-center gap-3 py-8 text-sm text-muted" role="status" aria-live="polite"><span className="h-5 w-5 animate-spin rounded-full border-2 border-brand/20 border-t-brand" />{label}</div>;
}

export function EmptyState({ children = 'Aucun résultat pour le moment.' }) {
  return <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-sm text-muted">{children}</div>;
}

export function usePeriodicRefresh(refresh, enabled = true, pause = false) {
  useEffect(() => {
    if (!enabled || pause) return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, 45000);
    return () => window.clearInterval(timer);
  }, [refresh, enabled, pause]);
}

export function listFrom(data, keys) {
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return null;
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return `${new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(date)} UTC`;
}

export function formatMoney(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Number(value));
}

export function routeName(city, code) {
  return `${city || code || '—'}${city && code ? ` (${code})` : ''}`;
}

export function statusLabel(status, valid, sold) {
  if (status === 'revoque') return 'Refusé par un aéroport';
  if (valid === false && status === 'valide') return 'Annulé';
  if (valid === false && status === 'en_attente') return 'Annulé avant validation';
  if (sold) return 'Vendu';
  if (status === 'valide' && valid !== false) return 'En vente';
  if (status === 'en_attente') return 'En attente de validation';
  return '—';
}

export function StatusBadge({ children }) {
  const text = String(children || '');
  const color = /en vente|validé|vendu/i.test(text)
    ? 'bg-emerald-50 text-emerald-800 ring-emerald-600/15'
    : /refusé|annulé|remboursé/i.test(text)
      ? 'bg-rose-50 text-rose-800 ring-rose-600/15'
      : 'bg-amber-50 text-amber-900 ring-amber-600/15';
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${color}`}>{text}</span>;
}

export function AirportPicker({ id, label, value, onChange, publicSearch = false, hint }) {
  const [query, setQuery] = useState(value?.iata ? `${value.ville || value.iata} (${value.iata}), ${value.nom || ''}` : '');
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (value?.iata) return undefined;
    const normalized = query.trim();
    if (normalized.length < 2) {
      setResults([]);
      setError('');
      return undefined;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      const route = publicSearch
        ? `/public/aeroports?q=${encodeURIComponent(normalized)}&limit=10`
        : `/aeroports?q=${encodeURIComponent(normalized)}&limit=10`;
      const response = await api(route, { auth: !publicSearch });
      if (!active) return;
      setLoading(false);
      if (!response.ok) {
        setError(getError(response, 'Impossible de rechercher les aéroports.'));
        setResults([]);
        return;
      }
      const rows = listFrom(response.data, ['aeroports', 'items']);
      if (!rows) {
        setError('Réponse inattendue lors de la recherche des aéroports.');
        setResults([]);
        return;
      }
      setResults(rows);
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, value?.iata, publicSearch]);

  function choose(airport) {
    onChange(airport);
    setQuery(`${airport.ville || airport.iata} (${airport.iata}), ${airport.nom || ''}`);
    setResults([]);
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">{label}</label>
      <input
        id={id}
        className={inputClass}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          if (value) onChange(null);
        }}
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={results.length > 0}
        aria-controls={`${id}-results`}
        placeholder="Rechercher une ville, un aéroport ou un code IATA"
      />
      {hint && <p className="mt-1.5 text-xs leading-5 text-muted">{hint}</p>}
      {loading && <p className="mt-1 text-xs text-muted" role="status">Recherche…</p>}
      {error && <p className="mt-1 text-xs text-rose-700" role="alert">{error}</p>}
      {results.length > 0 && (
        <ul id={`${id}-results`} role="listbox" className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
          {results.map((airport) => (
            <li key={airport.iata} role="option" aria-selected="false">
              <button type="button" className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => choose(airport)}>
                <span className="font-semibold text-ink">{airport.ville || airport.iata} ({airport.iata})</span>
                <span className="block text-xs text-muted">{airport.nom || 'Nom indisponible'}{airport.pays ? ` · ${airport.pays}` : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {query.trim().length === 1 && <p className="mt-1 text-xs text-muted">Saisissez au moins 2 caractères.</p>}
    </div>
  );
}

export async function fetchList(path, keys, options = {}) {
  const response = await api(path, options);
  if (!response.ok) return { ...response, rows: null };
  const rows = listFrom(response.data, keys);
  return rows ? { ...response, rows } : { ...response, ok: false, status: -1, rows: null, data: { erreur: 'Réponse inattendue de l’API.' } };
}

export function ApiError({ result }) {
  if (!result || result.ok) return null;
  return <Alert>{getError(result)}</Alert>;
}

export function ExternalNote({ children }) {
  return <p className="text-xs leading-5 text-muted">{children}</p>;
}

export function InlineLink({ to, children }) {
  return <Link className="font-semibold text-brand underline-offset-4 hover:underline" to={to}>{children}</Link>;
}
