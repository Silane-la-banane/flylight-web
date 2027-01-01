import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, getError } from '../api.js';
import {
  Alert, AirportPicker, EmptyState, Field, Loading, PageTitle, Panel, StatusBadge,
  dangerButton, fetchList, formatDate, formatMoney, inputClass,
  primaryButton, routeName, secondaryButton, statusLabel, usePeriodicRefresh,
} from '../shared.jsx';

const PAGE_SIZE = 50;

function sum(rows, key) {
  return rows.reduce((total, row) => total + Number(row[key] || 0), 0);
}

function matchingFlightTotal(rows, body) {
  return sum(rows.filter((row) =>
    row.iata_depart === body.iata_depart
    && row.iata_arrivee === body.iata_arrivee
    && new Date(row.date_heure_depart).getTime() === new Date(body.date_heure_depart).getTime()
    && Number(row.prix) === Number(body.prix)
    && (row.classe || null) === (body.classe || null)
    && (row.avion || null) === (body.avion || null)), 'billets_total');
}

function groupFlights(rows) {
  const grouped = new Map();
  for (const row of rows) {
    const key = `${row.iata_depart}|${row.iata_arrivee}|${row.date_heure_depart}`;
    if (!grouped.has(key)) grouped.set(key, { ...row, lines: [] });
    grouped.get(key).lines.push(row);
  }
  return Array.from(grouped.values()).map((flight) => ({
    ...flight,
    billets_total: sum(flight.lines, 'billets_total'),
    billets_vendus: sum(flight.lines, 'billets_vendus'),
    billets_non_vendus: sum(flight.lines, 'billets_non_vendus'),
    billets_en_attente_validation: sum(flight.lines, 'billets_en_attente_validation'),
    billets_attente_depart: sum(flight.lines, 'billets_attente_depart'),
    billets_attente_arrivee: sum(flight.lines, 'billets_attente_arrivee'),
    billets_revoques: sum(flight.lines, 'billets_revoques'),
    billets_annules: sum(flight.lines, 'billets_annules'),
    id_billet_reference: flight.lines[0].id_billet_reference,
  }));
}

function flightStatus(flight) {
  if (flight.billets_annules === flight.billets_total && flight.billets_total > 0) return 'Annulé';
  if (flight.billets_revoques > 0) return 'Refusé par un aéroport';
  if (flight.billets_en_attente_validation > 0) return 'En attente de validation';
  if (new Date(flight.date_heure_depart).getTime() < Date.now()) return 'Terminé';
  return 'En vente';
}

function FlightCard({ flight, onCancel, busy, onOpenTickets }) {
  const state = flightStatus(flight);
  const past = new Date(flight.date_heure_depart).getTime() < Date.now();
  const canCancel = !past && flight.billets_annules < flight.billets_total;
  const waiting = [];
  if (flight.billets_attente_depart > 0) waiting.push(`aéroport de départ (${flight.iata_depart})`);
  if (flight.billets_attente_arrivee > 0) waiting.push(`aéroport d’arrivée (${flight.iata_arrivee})`);
  return (
    <article className="rounded-xl border border-slate-200 bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Vol {flight.iata_depart} → {flight.iata_arrivee}</p>
          <h3 className="mt-1 text-lg font-bold text-ink">{routeName(flight.ville_depart, flight.iata_depart)} vers {routeName(flight.ville_arrivee, flight.iata_arrivee)}</h3>
          <p className="mt-1 text-sm text-muted">{formatDate(flight.date_heure_depart)} · Arrivée {formatDate(flight.date_heure_arrivee)}</p>
        </div>
        <StatusBadge>{state}</StatusBadge>
      </div>
      {state === 'En attente de validation' && waiting.length > 0 && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">En attente des validations de : {waiting.join(' et ')}.</p>}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Billets" value={flight.billets_total} />
        <Metric label="Vendus" value={flight.billets_vendus} />
        <Metric label="Non vendus" value={flight.billets_non_vendus} />
        <Metric label="Annulés" value={flight.billets_annules} />
      </div>
      <p className="mt-3 text-xs text-muted">Estimation des ventes : {formatMoney(flight.lines.reduce((total, line) => total + Number(line.billets_vendus || 0) * Number(line.prix || 0), 0))} (hors remboursements)</p>
      <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
        {flight.lines.map((line) => (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm" key={line.id_billet_reference}>
            <span className="text-muted">{line.classe ? String(line.classe).replace('economique', 'économique').replace('premiere', 'première') : 'Classe —'} · {line.avion || 'Avion —'} · {formatMoney(line.prix)} / billet</span>
            <span className="font-semibold text-ink">{line.billets_vendus || 0} vendu(s)</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={secondaryButton} onClick={() => onOpenTickets()}>Consulter tous les billets</button>
        {canCancel && <button type="button" className={dangerButton} disabled={busy} onClick={() => onCancel(flight)}>{busy ? 'Annulation…' : 'Annuler le vol'}</button>}
      </div>
    </article>
  );
}

function Metric({ label, value }) {
  return <div className="rounded-xl bg-slate-50 px-3 py-2"><p className="text-xs text-muted">{label}</p><p className="mt-0.5 text-lg font-bold tabular-nums text-ink">{value ?? 0}</p></div>;
}

export function CompanyDashboard() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pauseRefresh, setPauseRefresh] = useState(false);
  const [period, setPeriod] = useState('a_venir');
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [pendingRetry, setPendingRetry] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    const result = await fetchList('/compagnie/vols?limit=100&offset=0', ['vols', 'lignes', 'items']);
    setLoading(false);
    if (!result.ok) {
      setError(getError(result));
      setPauseRefresh(result.status === 429);
      return;
    }
    setRows(result.rows);
    setHasMore(result.rows.length === 100);
    setError('');
    setPauseRefresh(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  usePeriodicRefresh(refresh, true, pauseRefresh);
  useEffect(() => {
    if (location.state?.success) {
      setNotice(location.state.success);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  const flights = useMemo(() => groupFlights(rows), [rows]);
  const filtered = flights.filter((flight) => {
    const isPast = new Date(flight.date_heure_depart).getTime() < Date.now();
    return period === 'passes' ? isPast : !isPast;
  });

  async function loadMore() {
    setLoadingMore(true);
    const result = await fetchList(`/compagnie/vols?limit=100&offset=${rows.length}`, ['vols', 'lignes', 'items']);
    setLoadingMore(false);
    if (!result.ok) {
      setError(getError(result));
      setPauseRefresh(result.status === 429);
      return;
    }
    setRows((current) => [...current, ...result.rows]);
    setHasMore(result.rows.length === 100);
    setError('');
  }

  async function cancelFlight(flight) {
    const sold = sum(flight.lines, 'billets_vendus');
    const confirmation = `Annuler le vol ${routeName(flight.ville_depart, flight.iata_depart)} vers ${routeName(flight.ville_arrivee, flight.iata_arrivee)} du ${formatDate(flight.date_heure_depart)} : ${flight.billets_total} billets, dont ${sold} vendus seront remboursés. Cette action est irréversible.`;
    if (!window.confirm(confirmation)) return;
    setBusyId(flight.id_billet_reference);
    setError('');
    setNotice('');
    const result = await api(`/compagnie/vols/${flight.id_billet_reference}/annuler`, { method: 'POST', timeoutMs: 90000 });
    setBusyId(null);
    await refresh();
    if (!result.ok) {
      setPendingRetry(null);
      setError(result.status === 0
        ? 'La requête a expiré. La liste a été actualisée : vérifiez l’état du vol avant toute nouvelle action.'
        : getError(result));
      return;
    }
    const pending = Number(result.data?.remboursements_en_cours || 0);
    setPendingRetry(pending > 0 ? flight : null);
    setNotice(pending > 0
      ? `Vol annulé. ${pending} remboursement(s) sont encore en cours de traitement.`
      : `Vol annulé. ${Number(result.data?.remboursements_effectues || 0)} remboursement(s) effectué(s).`);
  }

  async function retryFlightCancellation() {
    if (!pendingRetry) return;
    setBusyId(pendingRetry.id_billet_reference);
    const result = await api(`/compagnie/vols/${pendingRetry.id_billet_reference}/annuler`, { method: 'POST', timeoutMs: 90000 });
    setBusyId(null);
    await refresh();
    if (!result.ok) {
      setError(getError(result));
      return;
    }
    const pending = Number(result.data?.remboursements_en_cours || 0);
    setPendingRetry(pending > 0 ? pendingRetry : null);
    setNotice(pending > 0 ? `${pending} remboursement(s) sont toujours en cours.` : 'Les remboursements en attente ont été traités.');
  }

  return (
    <div>
      <PageTitle eyebrow="Espace compagnie" title="Tableau de bord" description="Suivez les vols et les billets de votre compagnie." actions={<Link className={primaryButton} to="/compagnie/nouveau-lot">Créer un lot</Link>} />
      {notice && <Alert kind="success" className="mb-5">{notice}{pendingRetry && <button className="ml-3 font-bold underline" type="button" disabled={busyId === pendingRetry.id_billet_reference} onClick={retryFlightCancellation}>Relancer le traitement</button>}</Alert>}
      {error && <Alert className="mb-5">{error}</Alert>}
      <Panel title="Vos vols" description="Les compteurs et statuts sont fournis par l’API et mis à jour automatiquement." actions={<button className={secondaryButton} type="button" onClick={refresh}>Actualiser</button>}>
        <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filtrer les vols">
          {[['a_venir', 'À venir'], ['passes', 'Passés']].map(([value, label]) => (
            <button type="button" key={value} onClick={() => setPeriod(value)} aria-pressed={period === value} className={`rounded-full px-4 py-2 text-sm font-semibold ${period === value ? 'bg-brand text-canvas' : 'bg-slate-100 text-ink hover:bg-slate-200'}`}>{label}</button>
          ))}
        </div>
        {loading ? <Loading label="Chargement des vols…" /> : filtered.length === 0 ? <EmptyState>Aucun vol {period === 'passes' ? 'passé' : 'à venir'} pour le moment.</EmptyState> : (
          <div className="grid gap-4 xl:grid-cols-2">
            {filtered.map((flight) => <FlightCard key={`${flight.iata_depart}-${flight.iata_arrivee}-${flight.date_heure_depart}`} flight={flight} onCancel={cancelFlight} busy={busyId === flight.id_billet_reference} onOpenTickets={() => navigate('/compagnie/billets')} />)}
          </div>
        )}
        {hasMore && <button type="button" className={`${secondaryButton} mt-5`} disabled={loadingMore} onClick={loadMore}>{loadingMore ? 'Chargement…' : 'Charger plus de vols'}</button>}
      </Panel>
    </div>
  );
}

export function dateToUtc(value) {
  if (!value) return '';
  return new Date(`${value}:00Z`).toISOString();
}

export function validateBatchQuantity(value) {
  const quantity = Number(value);
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= 500;
}

export function validateBatchCarbon(value) {
  if (value === '' || value === null || value === undefined) return true;
  const carbon = Number(value);
  return Number.isInteger(carbon) && carbon >= 0;
}

export function validateBatchSeats(seats) {
  return seats.length >= 1
    && seats.length <= 500
    && seats.every((seat) => seat.length > 0 && seat.length <= 10)
    && new Set(seats).size === seats.length;
}

export function CreateBatchPage() {
  const [departure, setDeparture] = useState(null);
  const [arrival, setArrival] = useState(null);
  const [form, setForm] = useState({
    date_heure_depart: '', date_heure_arrivee: '', prix: '', classe: 'economique',
    avion: '', bilan_carbone: '', quantite: '1', sieges: '',
  });
  const [numbering, setNumbering] = useState('quantite');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();

  function update(key, value) { setForm((current) => ({ ...current, [key]: value })); }

  function parseSeats() {
    const seats = form.sieges.split(/[\s,;]+/).map((seat) => seat.trim()).filter(Boolean);
    return seats;
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!departure?.iata || !arrival?.iata) return setError('Sélectionnez les aéroports de départ et d’arrivée dans les résultats.');
    if (departure.iata === arrival.iata) return setError('Les aéroports de départ et d’arrivée doivent être différents.');
    const departureDate = new Date(`${form.date_heure_depart}:00Z`);
    const arrivalDate = new Date(`${form.date_heure_arrivee}:00Z`);
    if (Number.isNaN(departureDate.getTime()) || departureDate.getTime() <= Date.now()) return setError('La date et l’heure de départ doivent être dans le futur (UTC).');
    if (Number.isNaN(arrivalDate.getTime()) || arrivalDate <= departureDate) return setError('L’arrivée doit être après le départ.');
    const price = Number(form.prix);
    if (!Number.isFinite(price) || price < 0 || price > 1000000000) return setError('Le prix doit être compris entre 0 et 1 000 000 000 €.');

    const body = {
      iata_depart: departure.iata,
      iata_arrivee: arrival.iata,
      prix: price,
      date_heure_depart: dateToUtc(form.date_heure_depart),
      date_heure_arrivee: dateToUtc(form.date_heure_arrivee),
    };
    if (form.classe) body.classe = form.classe;
    if (form.avion.trim()) body.avion = form.avion.trim();
    if (form.bilan_carbone !== '') {
      const carbon = Number(form.bilan_carbone);
      if (!validateBatchCarbon(form.bilan_carbone)) return setError('Le bilan carbone doit être un entier positif ou nul.');
      body.bilan_carbone = carbon;
    }
    if (numbering === 'quantite') {
      const quantity = Number(form.quantite);
      if (!validateBatchQuantity(form.quantite)) return setError('La quantité doit être un entier de 1 à 500.');
      body.quantite = quantity;
    } else {
      const seats = parseSeats();
      if (!validateBatchSeats(seats)) {
        return setError('Saisissez de 1 à 500 numéros de siège uniques, de 1 à 10 caractères chacun.');
      }
      body.sieges = seats;
    }

    const quantity = numbering === 'quantite' ? Number(form.quantite) : parseSeats().length;
    const confirmation = `Créer ${quantity} billets ${departure.iata} vers ${arrival.iata}, le ${formatDate(body.date_heure_depart)}, ${formatMoney(price)} chacun. Les billets ne seront visibles qu’après validation des deux aéroports.`;
    if (!window.confirm(confirmation)) return;
    setBusy(true);
    const snapshot = await fetchList('/compagnie/vols?limit=100&offset=0', ['vols', 'lignes', 'items']);
    const beforeTotal = snapshot.ok ? matchingFlightTotal(snapshot.rows, body) : null;
    const result = await api('/billets', { method: 'POST', body });
    setBusy(false);
    if (!result.ok) {
      if (result.status === 0) {
        const current = await fetchList('/compagnie/vols?limit=100&offset=0', ['vols', 'lignes', 'items']);
        if (beforeTotal !== null && current.ok) {
          const appeared = matchingFlightTotal(current.rows, body) > beforeTotal;
          setNotice(appeared
            ? 'La requête a expiré, mais un lot correspondant apparaît dans le tableau de bord. Ne soumettez pas à nouveau.'
            : 'La requête a expiré. Le tableau de bord a été actualisé et aucun lot correspondant supplémentaire n’apparaît; vérifiez les données avant de décider de réessayer.');
        } else {
          setNotice('La requête a expiré et le tableau de bord n’a pas pu être vérifié. Ne soumettez pas à nouveau avant d’avoir contrôlé les vols.');
        }
      } else {
        setError(getError(result));
      }
      return;
    }
    navigate('/compagnie', { state: { success: `Lot créé (${Number(result.data?.quantite_creee || quantity)} billets). Ils seront visibles des voyageurs après validation par les aéroports de départ (${departure.iata}) et d’arrivée (${arrival.iata}).` } });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle eyebrow="Espace compagnie" title="Créer un lot de billets" description="Les champs d’horaire sont saisis en UTC; les heures affichées portent le libellé UTC." />
      <Panel>
        {error && <Alert className="mb-4">{error}</Alert>}
        {notice && <Alert kind="info" className="mb-4">{notice} <Link className="font-semibold underline" to="/compagnie">Consulter le tableau de bord</Link></Alert>}
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          <AirportPicker id="batch-departure" label="Aéroport de départ *" value={departure} onChange={setDeparture} />
          <AirportPicker id="batch-arrival" label="Aéroport d’arrivée *" value={arrival} onChange={setArrival} />
          <Field id="batch-departure-date" label="Départ (UTC) *" type="datetime-local" required value={form.date_heure_depart} onChange={(event) => update('date_heure_depart', event.target.value)} />
          <Field id="batch-arrival-date" label="Arrivée (UTC) *" type="datetime-local" required value={form.date_heure_arrivee} onChange={(event) => update('date_heure_arrivee', event.target.value)} />
          <Field id="batch-price" label="Prix par billet (€) *" type="number" step="0.01" min="0" max="1000000000" required value={form.prix} onChange={(event) => update('prix', event.target.value)} />
          <Field id="batch-class" label="Classe">
            <select id="batch-class" className={inputClass} value={form.classe} onChange={(event) => update('classe', event.target.value)}>
              <option value="economique">Économique</option><option value="affaires">Affaires</option><option value="premiere">Première</option>
            </select>
          </Field>
          <Field id="batch-plane" label="Avion" maxLength={50} value={form.avion} onChange={(event) => update('avion', event.target.value)} />
          <Field id="batch-carbon" label="Bilan carbone (valeur brute)" type="number" min="0" step="1" value={form.bilan_carbone} onChange={(event) => update('bilan_carbone', event.target.value)} />
          <div className="sm:col-span-2">
            <span className="block text-sm font-semibold text-ink">Numérotation des sièges</span>
            <div className="mt-2 flex flex-wrap gap-2">
              <label className={`cursor-pointer rounded-xl border px-4 py-3 text-sm ${numbering === 'quantite' ? 'border-brand bg-brand/5 text-brand' : 'border-slate-200 text-muted'}`}>
                <input className="sr-only" type="radio" name="numbering" value="quantite" checked={numbering === 'quantite'} onChange={() => setNumbering('quantite')} /> Quantité automatique
              </label>
              <label className={`cursor-pointer rounded-xl border px-4 py-3 text-sm ${numbering === 'sieges' ? 'border-brand bg-brand/5 text-brand' : 'border-slate-200 text-muted'}`}>
                <input className="sr-only" type="radio" name="numbering" value="sieges" checked={numbering === 'sieges'} onChange={() => setNumbering('sieges')} /> Liste de sièges
              </label>
            </div>
          </div>
          {numbering === 'quantite'
            ? <Field className="sm:col-span-2" id="batch-quantity" label="Quantité (1 à 500) *" type="number" min="1" max="500" step="1" required value={form.quantite} onChange={(event) => update('quantite', event.target.value)} />
            : <Field className="sm:col-span-2" id="batch-seats" label="Numéros de sièges *" hint="Séparez les numéros par une virgule, un espace ou un retour à la ligne. Chaque numéro doit être unique." required value={form.sieges} onChange={(event) => update('sieges', event.target.value)} />}
          <button className={`${primaryButton} sm:col-span-2`} disabled={busy}>{busy ? 'Création en cours…' : 'Vérifier et créer le lot'}</button>
          <p className="sm:col-span-2 text-xs leading-5 text-muted">Les billets ne sont jamais visibles des voyageurs avant validation par les deux aéroports. En cas de délai réseau, vérifiez le tableau de bord avant de soumettre à nouveau.</p>
        </form>
      </Panel>
    </div>
  );
}

export function CompanyTicketsPage() {
  const [filters, setFilters] = useState({ vendu: '', valide: '', periode: 'a_venir' });
  const [offset, setOffset] = useState(0);
  const [rows, setRows] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pauseRefresh, setPauseRefresh] = useState(false);

  const refresh = useCallback(async (pageOffset = 0, append = false) => {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(pageOffset), periode: filters.periode });
    if (filters.vendu !== '') params.set('vendu', filters.vendu);
    if (filters.valide !== '') params.set('valide', filters.valide);
    const result = await fetchList(`/billets?${params}`, ['billets', 'items']);
    setLoading(false);
    if (!result.ok) {
      setError(getError(result));
      setPauseRefresh(result.status === 429);
      return;
    }
    if (!append && pageOffset === 0) setOffset(0);
    setRows((current) => append ? [...current, ...result.rows] : result.rows);
    setHasMore(result.rows.length === PAGE_SIZE);
    setError('');
    setPauseRefresh(false);
  }, [filters]);

  useEffect(() => {
    setLoading(true);
    setOffset(0);
    setRows([]);
    refresh(0, false);
  }, [filters, refresh]);
  const refreshFirstPage = useCallback(() => refresh(0, false), [refresh]);
  usePeriodicRefresh(refreshFirstPage, true, pauseRefresh);

  async function cancelTicket(ticket) {
    if (!window.confirm(`Annuler le billet ${ticket.num_siege || ticket.id_billet} ? S’il est vendu, son prix sera remboursé. Cette action est irréversible.`)) return;
    setBusyId(ticket.id_billet);
    setError('');
    setNotice('');
    setOffset(0);
    const result = await api(`/billets/${ticket.id_billet}/annuler`, { method: 'POST' });
    setBusyId(null);
    await refresh(0, false);
    if (!result.ok) {
      setError(result.status === 0 ? 'La requête n’a pas reçu de réponse. La liste a été actualisée; vérifiez l’état du billet avant toute nouvelle action.' : getError(result));
      return;
    }
    setNotice(result.status === 202
      ? 'Billet annulé. Le remboursement est en cours de traitement; utilisez « Relancer le remboursement » si nécessaire.'
      : 'Billet annulé. Le remboursement a été traité si le billet était vendu.');
  }

  async function retryRefund(ticket) {
    setBusyId(ticket.id_billet);
    setOffset(0);
    const result = await api(`/billets/${ticket.id_billet}/annuler`, { method: 'POST' });
    setBusyId(null);
    await refresh(0, false);
    if (!result.ok) setError(getError(result));
    else setNotice(result.status === 202 ? 'Le remboursement est toujours en cours.' : 'Remboursement traité.');
  }

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
    setOffset(0);
    setRows([]);
  }

  return (
    <div>
      <PageTitle eyebrow="Espace compagnie" title="Billets" description="Les acheteurs restent anonymes : seuls les statuts de vente et de remboursement sont affichés." />
      {notice && <Alert kind="success" className="mb-4">{notice}</Alert>}
      {error && <Alert className="mb-4">{error}</Alert>}
      <Panel title="Liste des billets" actions={<button className={secondaryButton} type="button" onClick={() => refresh(0, false)}>Actualiser</button>}>
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <FilterSelect id="filter-period" label="Période" value={filters.periode} onChange={(value) => updateFilter('periode', value)} options={[['a_venir', 'À venir'], ['passes', 'Passés']]} />
          <FilterSelect id="filter-sold" label="Vente" value={filters.vendu} onChange={(value) => updateFilter('vendu', value)} options={[['', 'Tous'], ['true', 'Vendus'], ['false', 'Non vendus']]} />
          <FilterSelect id="filter-valid" label="Validité" value={filters.valide} onChange={(value) => updateFilter('valide', value)} options={[['', 'Toutes'], ['true', 'Valides'], ['false', 'Annulés']]} />
        </div>
        {loading ? <Loading label="Chargement des billets…" /> : rows.length === 0 ? <EmptyState>Aucun billet ne correspond à ces filtres.</EmptyState> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-muted">
                <tr>{['Siège', 'Trajet', 'Départ (UTC)', 'Prix', 'Classe', 'Validation', 'Vente / remboursement', 'Action'].map((head) => <th className="px-3 py-3 font-semibold" key={head}>{head}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((ticket) => <tr key={ticket.id_billet}>
                  <td className="px-3 py-3 font-semibold text-ink"><Link className="text-brand underline-offset-4 hover:underline" to={`/compagnie/billets/${ticket.id_billet}`}>{ticket.num_siege || ticket.id_billet}</Link></td>
                  <td className="px-3 py-3">{ticket.iata_depart} → {ticket.iata_arrivee}</td>
                  <td className="px-3 py-3">{formatDate(ticket.date_heure_depart)}</td>
                  <td className="px-3 py-3">{formatMoney(ticket.prix)}</td>
                  <td className="px-3 py-3">{ticket.classe || '—'}</td>
                  <td className="px-3 py-3"><StatusBadge>{statusLabel(ticket.statut_validation, ticket.est_valide, false)}</StatusBadge></td>
                  <td className="px-3 py-3"><div className="space-y-1"><span className="block">{ticket.vendu ? 'Vendu' : 'Non vendu'}</span>{ticket.remboursement && <span className="block text-xs text-muted">{ticket.remboursement === 'en_cours' ? 'Remboursement en cours' : 'Remboursé'}</span>}</div></td>
                  <td className="px-3 py-3">
                    {ticket.remboursement === 'en_cours'
                      ? <button className={secondaryButton} type="button" disabled={busyId === ticket.id_billet} onClick={() => retryRefund(ticket)}>{busyId === ticket.id_billet ? 'Traitement…' : 'Relancer le remboursement'}</button>
                      : ticket.est_valide && new Date(ticket.date_heure_depart).getTime() > Date.now() && <button className={dangerButton} type="button" disabled={busyId === ticket.id_billet} onClick={() => cancelTicket(ticket)}>{busyId === ticket.id_billet ? 'Annulation…' : 'Annuler'}</button>}
                  </td>
                </tr>)}
              </tbody>
            </table>
          </div>
        )}
        {hasMore && <button className={`${secondaryButton} mt-5`} type="button" disabled={loading} onClick={() => { const next = offset + PAGE_SIZE; setOffset(next); refresh(next, true); }}>Charger plus</button>}
      </Panel>
    </div>
  );
}

export function CompanyTicketDetailPage() {
  const { id } = useParams();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const result = await api(`/billets/${encodeURIComponent(id)}`);
    setLoading(false);
    if (!result.ok) {
      setError(getError(result, 'Impossible de charger ce billet.'));
      return;
    }
    setTicket(result.data?.billet || result.data);
    setError('');
  }, [id]);

  useEffect(() => { setLoading(true); refresh(); }, [refresh]);
  usePeriodicRefresh(refresh, true);

  async function cancel(retry = false) {
    if (!ticket) return;
    if (!retry && !window.confirm(`Annuler le billet ${ticket.num_siege || ticket.id_billet} ? S’il est vendu, son prix sera remboursé. Cette action est irréversible.`)) return;
    setBusy(true);
    setError('');
    const result = await api(`/billets/${ticket.id_billet}/annuler`, { method: 'POST' });
    setBusy(false);
    await refresh();
    if (!result.ok) {
      setError(result.status === 0 ? 'La requête n’a pas reçu de réponse. Le billet a été actualisé; vérifiez son état avant toute nouvelle action.' : getError(result));
      return;
    }
    setNotice(result.status === 202 ? 'Billet annulé. Le remboursement est en cours de traitement.' : 'Billet annulé. Le remboursement a été traité si le billet était vendu.');
  }

  if (loading) return <Loading label="Chargement du billet…" />;
  if (!ticket && error) return <div className="mx-auto max-w-2xl"><Alert>{error}</Alert><Link className="mt-4 inline-block font-semibold text-brand" to="/compagnie/billets">Retour aux billets</Link></div>;

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle eyebrow="Espace compagnie" title={`Billet ${ticket?.num_siege || ticket?.id_billet}`} description="Les informations personnelles des voyageurs ne sont jamais accessibles depuis cet espace." actions={<Link className={secondaryButton} to="/compagnie/billets">Retour aux billets</Link>} />
      {error && <Alert className="mb-4">{error}</Alert>}
      {notice && <Alert kind="success" className="mb-4">{notice}</Alert>}
      <Panel title="Détails du billet">
        <dl className="grid gap-3 sm:grid-cols-2">
          <Detail label="Trajet" value={`${routeName(ticket?.ville_depart, ticket?.iata_depart)} vers ${routeName(ticket?.ville_arrivee, ticket?.iata_arrivee)}`} />
          <Detail label="Compagnie" value={ticket?.compagnie} />
          <Detail label="Départ" value={formatDate(ticket?.date_heure_depart)} />
          <Detail label="Arrivée" value={formatDate(ticket?.date_heure_arrivee)} />
          <Detail label="Siège" value={ticket?.num_siege} />
          <Detail label="Prix" value={formatMoney(ticket?.prix)} />
          <Detail label="Classe" value={ticket?.classe} />
          <Detail label="Avion" value={ticket?.avion} />
          <Detail label="Bilan carbone" value={ticket?.bilan_carbone} />
          <Detail label="Statut" value={statusLabel(ticket?.statut_validation, ticket?.est_valide, ticket?.vendu)} />
          <Detail label="Validation au départ" value={ticket?.validation_depart} />
          <Detail label="Validation à l’arrivée" value={ticket?.validation_arrivee} />
          <Detail label="Vente" value={ticket?.vendu ? 'Vendu' : 'Non vendu'} />
          <Detail label="Remboursement" value={ticket?.remboursement === 'en_cours' ? 'En cours' : ticket?.remboursement === 'effectue' ? 'Effectué' : '—'} />
        </dl>
        {ticket?.remboursement === 'en_cours'
          ? <button className={`${secondaryButton} mt-5`} type="button" disabled={busy} onClick={() => cancel(true)}>{busy ? 'Traitement…' : 'Relancer le remboursement'}</button>
          : ticket?.est_valide && new Date(ticket.date_heure_depart).getTime() > Date.now() && <button className={`${dangerButton} mt-5`} type="button" disabled={busy} onClick={() => cancel()}>{busy ? 'Annulation…' : 'Annuler le billet'}</button>}
      </Panel>
    </div>
  );
}

function Detail({ label, value }) {
  return <div className="rounded-xl bg-slate-50 px-4 py-3"><dt className="text-xs font-medium text-muted">{label}</dt><dd className="mt-1 break-words text-sm font-semibold text-ink">{value ?? '—'}</dd></div>;
}

function FilterSelect({ id, label, value, onChange, options }) {
  return <div><label className="block text-sm font-semibold text-ink" htmlFor={id}>{label}</label><select className={inputClass} id={id} value={value} onChange={(event) => onChange(event.target.value)}>{options.map(([optionValue, text]) => <option value={optionValue} key={optionValue}>{text}</option>)}</select></div>;
}
