import { useCallback, useEffect, useState } from 'react';
import { api, getError } from '../api.js';
import {
  Alert, EmptyState, Loading, PageTitle, Panel, StatusBadge, dangerButton,
  fetchList, formatDate, formatMoney, primaryButton, routeName, secondaryButton, usePeriodicRefresh,
} from '../shared.jsx';

const TABS = [
  ['en_attente', 'À traiter'],
  ['attente_autre', 'Validés par mon aéroport'],
  ['valide', 'En vente'],
  ['revoque', 'Refusés'],
  ['annule', 'Annulés'],
];

export function validateRefusalReason(motive) {
  if (motive === null) return null;
  return motive.length <= 500 ? '' : 'Le motif de refus ne peut pas dépasser 500 caractères.';
}

export function AirportFlightCard({ flight, activeTab, onAction, busy }) {
  const roleText = flight.role_aeroport === 'depart' ? 'Vous validez le départ' : 'Vous validez l’arrivée';
  return (
    <article className="rounded-xl border border-slate-200 bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-brand">{roleText}</p>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-ink">{flight.compagnie || 'Compagnie —'}</span>
          </div>
          <h2 className="mt-2 text-lg font-bold text-ink">{routeName(flight.ville_depart, flight.iata_depart)} vers {routeName(flight.ville_arrivee, flight.iata_arrivee)}</h2>
          <p className="mt-1 text-sm text-muted">{formatDate(flight.date_heure_depart)} · Arrivée {formatDate(flight.date_heure_arrivee)}</p>
        </div>
        <StatusBadge>{activeTab === 'en_attente' ? 'À traiter' : TABS.find(([key]) => key === activeTab)?.[1]}</StatusBadge>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Prix par billet" value={formatMoney(flight.prix)} />
        <Metric label="Classe" value={flight.classe || '—'} />
        <Metric label="Billets" value={flight.billets_total ?? 0} />
        <Metric label="Vendus" value={flight.billets_vendus ?? 0} />
      </dl>
      {flight.avion && <p className="mt-3 text-sm text-muted">Avion : {flight.avion}</p>}
      {flight.bilan_carbone !== null && flight.bilan_carbone !== undefined && <p className="mt-1 text-sm text-muted">Bilan carbone : {flight.bilan_carbone}</p>}
      {activeTab === 'en_attente' && <p className="mt-3 text-sm text-muted">{flight.billets_a_traiter ?? 0} billet(s) attend(ent) votre décision.</p>}
      {activeTab === 'attente_autre' && <p className="mt-3 text-sm text-muted">{flight.billets_attente_autre_aeroport ?? 0} billet(s) attend(ent) l’autre aéroport.</p>}
      {activeTab === 'revoque' && flight.billets_revoques_par_mon_aeroport > 0 && <p className="mt-3 text-sm text-rose-800">Refusé par votre aéroport.</p>}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        {activeTab === 'en_attente' && <>
          <button type="button" className={primaryButton} disabled={busy} onClick={() => onAction('valider', flight)}>{busy ? 'Traitement…' : 'Valider'}</button>
          <button type="button" className={dangerButton} disabled={busy} onClick={() => onAction('revoquer', flight)}>{busy ? 'Traitement…' : 'Refuser'}</button>
        </>}
        {activeTab === 'attente_autre' && <button type="button" className={dangerButton} disabled={busy} onClick={() => onAction('revoquer', flight)}>{busy ? 'Traitement…' : 'Refuser le vol'}</button>}
        {activeTab === 'valide' && new Date(flight.date_heure_depart).getTime() > Date.now() && <button type="button" className={dangerButton} disabled={busy} onClick={() => onAction('annuler', flight)}>{busy ? 'Annulation…' : 'Annuler le vol'}</button>}
      </div>
    </article>
  );
}

function Metric({ label, value }) {
  return <div className="rounded-xl bg-slate-50 px-3 py-2"><dt className="text-xs text-muted">{label}</dt><dd className="mt-0.5 truncate text-sm font-bold text-ink">{value}</dd></div>;
}

export function AirportWorkspace() {
  const [tab, setTab] = useState('en_attente');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [pauseRefresh, setPauseRefresh] = useState(false);
  const [pendingRetry, setPendingRetry] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const refresh = useCallback(async () => {
    const result = await fetchList(`/aeroport/vols?statut=${tab}&limit=100&offset=0`, ['vols', 'lignes', 'items']);
    setLoading(false);
    if (!result.ok) {
      setError(result.status === 403 ? 'Votre compte n’est rattaché à aucun aéroport. Contactez l’administrateur.' : getError(result));
      setPauseRefresh(result.status === 429);
      return;
    }
    setRows(result.rows);
    setHasMore(result.rows.length === 100);
    setError('');
    setPauseRefresh(false);
  }, [tab]);

  useEffect(() => { setLoading(true); refresh(); }, [refresh]);
  usePeriodicRefresh(refresh, true, pauseRefresh);

  async function loadMore() {
    setLoadingMore(true);
    const result = await fetchList(`/aeroport/vols?statut=${tab}&limit=100&offset=${rows.length}`, ['vols', 'lignes', 'items']);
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

  async function act(action, flight) {
    const id = flight.id_billet_reference;
    let body;
    setPendingRetry(null);
    if (action === 'valider') {
      if (!window.confirm(`Valider votre contrôle pour le vol ${flight.iata_depart} → ${flight.iata_arrivee} du ${formatDate(flight.date_heure_depart)} ? Le vol ne sera en vente que si l’autre aéroport l’a également validé.`)) return;
    } else if (action === 'revoquer') {
      if (!window.confirm(`Refuser définitivement le vol ${flight.iata_depart} → ${flight.iata_arrivee} ? Un seul refus suffit à empêcher sa mise en vente. Un vol déjà en vente ne peut plus être refusé.`)) return;
      const motive = window.prompt('Motif de refus (facultatif, 500 caractères maximum) :');
      if (motive === null) return;
      const reasonError = validateRefusalReason(motive);
      if (reasonError) {
        setError(reasonError);
        return;
      }
      if (motive.trim()) body = { motif: motive.trim() };
    } else {
      const sold = Number(flight.billets_vendus || 0);
      if (!window.confirm(`Annuler le vol ${flight.iata_depart} → ${flight.iata_arrivee} du ${formatDate(flight.date_heure_depart)} : ${flight.billets_total} billets, dont ${sold} vendus seront remboursés. Cette action est irréversible.`)) return;
    }

    setBusyId(id);
    setError('');
    setNotice('');
    const result = await api(`/aeroport/vols/${id}/${action}`, {
      method: 'POST',
      body,
      timeoutMs: action === 'annuler' ? 90000 : 20000,
    });
    setBusyId(null);
    await refresh();
    if (!result.ok) {
      if (action === 'annuler') setPendingRetry(null);
      setError(result.status === 0
        ? 'La requête n’a pas reçu de réponse. La liste a été actualisée; vérifiez l’état du vol avant toute nouvelle action.'
        : getError(result));
      return;
    }

    if (action === 'valider') {
      const soldNow = Number(result.data?.billets_en_vente || 0);
      setNotice(soldNow > 0
        ? 'Le vol est maintenant en vente : les deux aéroports l’ont validé.'
        : `Validé. En attente de la validation de l’aéroport ${flight.role_aeroport === 'depart' ? 'd’arrivée' : 'de départ'}.`);
    } else if (action === 'revoquer') {
      setNotice('Vol refusé. Cette décision est définitive; le motif ne sera pas visible par la compagnie.');
    } else {
      const pending = Number(result.data?.remboursements_en_cours || 0);
      setPendingRetry(pending > 0 ? flight : null);
      setNotice(pending > 0
        ? `Vol annulé. ${pending} remboursement(s) sont encore en cours de traitement.`
        : `Vol annulé. ${Number(result.data?.remboursements_effectues || 0)} remboursement(s) effectué(s).`);
    }
  }

  async function retryRefund() {
    if (!pendingRetry) return;
    setBusyId(pendingRetry.id_billet_reference);
    const result = await api(`/aeroport/vols/${pendingRetry.id_billet_reference}/annuler`, { method: 'POST', timeoutMs: 90000 });
    setBusyId(null);
    await refresh();
    if (!result.ok) {
      setError(result.status === 0
        ? 'La relance n’a pas reçu de réponse. La liste a été actualisée; vérifiez le statut du remboursement.'
        : getError(result));
      return;
    }
    const pending = Number(result.data?.remboursements_en_cours || 0);
    setPendingRetry(pending > 0 ? pendingRetry : null);
    setNotice(pending > 0 ? `${pending} remboursement(s) sont toujours en cours.` : 'Les remboursements en attente ont été traités.');
  }

  return (
    <div>
      <PageTitle eyebrow="Espace aéroport" title="Contrôle des vols" description="Vous ne voyez que les vols au départ ou à l’arrivée de votre aéroport. La décision porte sur votre côté du contrôle." />
      {notice && <Alert kind="success" className="mb-4">{notice}{pendingRetry && <button className="ml-3 font-bold underline" type="button" disabled={busyId === pendingRetry.id_billet_reference} onClick={retryRefund}>Relancer le traitement</button>}</Alert>}
      {error && <Alert className="mb-4">{error}</Alert>}
      <Panel title="Vols" description="Actualisation automatique toutes les 45 secondes lorsque cette page est visible." actions={<button type="button" className={secondaryButton} onClick={refresh}>Actualiser</button>}>
        <div className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filtrer par statut de vol">
          {TABS.map(([value, label]) => <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${tab === value ? 'bg-brand text-canvas' : 'bg-slate-100 text-ink hover:bg-slate-200'}`}>{label}</button>)}
        </div>
        {loading ? <Loading label="Chargement des vols…" /> : rows.length === 0 ? <EmptyState>Aucun vol dans cette catégorie pour le moment.</EmptyState> : (
          <div className="grid gap-4 xl:grid-cols-2">
            {rows.map((flight) => <AirportFlightCard key={flight.id_billet_reference} flight={flight} activeTab={tab} onAction={act} busy={busyId === flight.id_billet_reference} />)}
          </div>
        )}
        {hasMore && <button type="button" className="mt-5 min-h-11 rounded-lg border border-slate-200 bg-surface px-4 py-2.5 text-sm font-semibold text-ink disabled:opacity-55" disabled={loadingMore} onClick={loadMore}>{loadingMore ? 'Chargement…' : 'Charger plus de vols'}</button>}
      </Panel>
    </div>
  );
}
