import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, getError } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Alert, Field, Loading, Panel, dangerButton, primaryButton } from '../shared.jsx';

function birthDate(value) {
  return value ? String(value).slice(0, 10) : '';
}

export function ProfilePage() {
  const { user, updateUser, startSession, clearSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nom: user?.nom || '',
    prenom: user?.prenom || '',
    mail: user?.mail || '',
    telephone: user?.telephone || '',
    date_naissance: birthDate(user?.date_naissance),
    mot_de_passe: '',
    confirmation: '',
  });
  const [airport, setAirport] = useState(null);
  const [airportError, setAirportError] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user?.iata_aeroport) return;
    let active = true;
    api(`/aeroports/${encodeURIComponent(user.iata_aeroport)}`).then((result) => {
      if (!active) return;
      if (!result.ok) setAirportError(getError(result, 'Impossible de charger le nom de l’aéroport.'));
      else setAirport(result.data);
    });
    return () => { active = false; };
  }, [user?.iata_aeroport]);

  function update(key, value) { setForm((current) => ({ ...current, [key]: value })); }

  async function save(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (form.mot_de_passe && form.mot_de_passe !== form.confirmation) {
      setError('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }
    if (form.mot_de_passe && (form.mot_de_passe.length < 8 || form.mot_de_passe.length > 200)) {
      setError('Le mot de passe doit contenir entre 8 et 200 caractères.');
      return;
    }
    const body = {};
    for (const key of ['nom', 'prenom', 'mail', 'telephone']) {
      const value = form[key].trim();
      if (value !== String(user?.[key] || '')) body[key] = value || null;
    }
    if (form.date_naissance !== birthDate(user?.date_naissance)) body.date_naissance = form.date_naissance || null;
    if (form.mot_de_passe) body.mot_de_passe = form.mot_de_passe;
    if (!Object.keys(body).length) {
      setNotice('Aucune modification à enregistrer.');
      return;
    }

    setBusy(true);
    const result = await api(`/users/${user.id_utilisateur}`, { method: 'PATCH', body });
    setBusy(false);
    if (!result.ok) {
      setError(getError(result));
      return;
    }
    const updatedUser = result.data?.user || result.data;
    if (result.data?.token) startSession(result.data.token);
    if (updatedUser?.id_utilisateur) {
      const profile = { ...updatedUser };
      delete profile.token;
      updateUser(profile);
    }
    setForm((current) => ({ ...current, mot_de_passe: '', confirmation: '' }));
    setNotice(form.mot_de_passe ? 'Profil mis à jour. Votre nouveau mot de passe est actif et les autres sessions ont été fermées.' : 'Profil mis à jour.');
  }

  async function removeAccount(event) {
    event.preventDefault();
    setError('');
    if (!window.confirm('Cette action est irréversible. Vos données personnelles seront effacées et vous ne pourrez plus vous connecter. Les billets de votre compagnie ou les décisions de validation restent enregistrés de façon anonyme. Continuer ?')) return;
    setDeleting(true);
    const result = await api('/me/supprimer', { method: 'POST', body: { mot_de_passe: deletePassword } });
    setDeleting(false);
    if (!result.ok) {
      setError(getError(result));
      return;
    }
    clearSession();
    navigate('/connexion', { replace: true, state: { message: 'Votre compte a été supprimé.' } });
  }

  if (!user) return <Loading label="Chargement du profil…" />;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-3xl font-bold tracking-tight text-ink">Mon profil</h1>
      {error && <Alert className="mb-4">{error}</Alert>}
      {notice && <Alert kind="success" className="mb-4">{notice}</Alert>}
      <Panel title="Informations personnelles" description="Modifiez uniquement les champs personnels autorisés.">
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={save}>
          <Field id="profile-nom" label="Nom" maxLength={50} required value={form.nom} onChange={(event) => update('nom', event.target.value)} />
          <Field id="profile-prenom" label="Prénom" maxLength={50} value={form.prenom} onChange={(event) => update('prenom', event.target.value)} />
          <Field className="sm:col-span-2" id="profile-mail" label="Adresse e-mail" type="email" required maxLength={255} autoComplete="email" value={form.mail} onChange={(event) => update('mail', event.target.value)} />
          <Field id="profile-phone" label="Téléphone" type="tel" maxLength={20} autoComplete="tel" value={form.telephone} onChange={(event) => update('telephone', event.target.value)} />
          <Field id="profile-birth" label="Date de naissance" type="date" value={form.date_naissance} onChange={(event) => update('date_naissance', event.target.value)} />
          <Field id="profile-password" label="Nouveau mot de passe" type="password" minLength={8} maxLength={200} autoComplete="new-password" value={form.mot_de_passe} onChange={(event) => update('mot_de_passe', event.target.value)} hint="Laissez vide pour ne pas le modifier." />
          <Field id="profile-password-confirm" label="Confirmer le nouveau mot de passe" type="password" minLength={8} maxLength={200} autoComplete="new-password" value={form.confirmation} onChange={(event) => update('confirmation', event.target.value)} />
          <div className="sm:col-span-2"><button className={primaryButton} disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer les modifications'}</button></div>
        </form>
      </Panel>

      <Panel className="mt-5" title="Rattachement professionnel" description="Ces informations sont en lecture seule. Contactez l’administrateur pour les modifier.">
        {user.nom_compagnie
          ? <ReadOnly label="Compagnie" value={user.nom_compagnie} />
          : <div className="space-y-2"><ReadOnly label="Matricule" value={user.matricule_aeroport} /><ReadOnly label="Code IATA" value={user.iata_aeroport} /><ReadOnly label="Aéroport" value={airport?.nom || airport?.ville || '—'} />{airportError && <Alert>{airportError}</Alert>}</div>}
      </Panel>

      <Panel className="mt-5 border-rose-200" title="Supprimer mon compte" description="Cette suppression est irréversible. Les données métier restent enregistrées de façon anonyme.">
        <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={removeAccount}>
          <Field className="flex-1" id="delete-account-password" label="Confirmez votre mot de passe" type="password" required autoComplete="current-password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} />
          <button type="submit" className={dangerButton} disabled={deleting}>{deleting ? 'Suppression…' : 'Supprimer le compte'}</button>
        </form>
      </Panel>
    </div>
  );
}

function ReadOnly({ label, value }) {
  return <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm"><span className="text-muted">{label}</span><span className="font-semibold text-ink">{value || '—'}</span></div>;
}
