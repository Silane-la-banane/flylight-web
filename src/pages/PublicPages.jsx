import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, getError } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Alert, AirportPicker, ExternalNote, Field, InlineLink, Panel, inputClass, primaryButton } from '../shared.jsx';

function PublicCard({ eyebrow, title, description, children }) {
  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-6 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-2 text-sm leading-6 text-muted">{description}</p>}
      </div>
      <Panel>{children}</Panel>
    </div>
  );
}

function FormResult({ error, success }) {
  return (
    <>
      {error && <Alert className="mb-4">{error}</Alert>}
      {success && <Alert kind="success" className="mb-4">{success}</Alert>}
    </>
  );
}

export function LoginPage() {
  const [form, setForm] = useState({ mail: '', mot_de_passe: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { startSession, status, role, notice, setNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (status === 'authenticated') navigate(role === 'compagnie' ? '/compagnie' : '/aeroport', { replace: true });
  }, [status, role, navigate]);

  useEffect(() => {
    setError(notice);
    if (notice) setNotice('');
  }, [notice, setNotice]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const result = await api('/login', { method: 'POST', auth: false, body: form });
    setBusy(false);
    if (!result.ok) {
      setError(result.status === 401 ? 'Identifiants incorrects.' : result.status === 429 ? 'Trop de tentatives, réessayez dans 15 minutes.' : getError(result));
      return;
    }
    if (!result.data?.token) {
      setError('La réponse de connexion ne contient pas de jeton de session.');
      return;
    }
    startSession(result.data.token);
  }

  return (
    <PublicCard eyebrow="Espace employés" title="Connexion" description="Connectez-vous avec votre compte employé FlyLights.">
      <FormResult error={error} />
      {location.state?.message && <Alert kind="info" className="mb-4">{location.state.message}</Alert>}
      <form className="space-y-4" onSubmit={submit}>
        <Field id="login-mail" label="Adresse e-mail" type="email" autoComplete="username" required maxLength={255} value={form.mail} onChange={(event) => setForm({ ...form, mail: event.target.value })} />
        <Field id="login-password" label="Mot de passe" type="password" autoComplete="current-password" required value={form.mot_de_passe} onChange={(event) => setForm({ ...form, mot_de_passe: event.target.value })} />
        <button className={`${primaryButton} w-full`} disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
      </form>
      <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm">
        <InlineLink to="/mot-de-passe-oublie">Mot de passe oublié ?</InlineLink>
        <InlineLink to="/demander-un-compte">Demander un compte</InlineLink>
      </div>
      <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-muted">Votre compte doit avoir été accepté par l’administrateur. Vous recevrez un e-mail à ce moment-là. Cet espace est réservé aux employés de compagnie et d’aéroport.</p>
    </PublicCard>
  );
}

const initialEmployee = {
  nom: '', prenom: '', mail: '', mot_de_passe: '', telephone: '', date_naissance: '',
  nom_compagnie: '', matricule_aeroport: '', iata_aeroport: '',
};

function AccountRequestPage({ kind }) {
  const isCompany = kind === 'compagnie';
  const [form, setForm] = useState(initialEmployee);
  const [airport, setAirport] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    const body = {
      nom: form.nom.trim(),
      prenom: form.prenom.trim() || undefined,
      mail: form.mail.trim(),
      mot_de_passe: form.mot_de_passe,
    };
    if (form.telephone.trim()) body.telephone = form.telephone.trim();
    if (form.date_naissance) body.date_naissance = form.date_naissance;
    if (isCompany) body.nom_compagnie = form.nom_compagnie.trim();
    else {
      body.matricule_aeroport = Number(form.matricule_aeroport);
      body.iata_aeroport = airport?.iata;
    }

    const result = await api(`/demandes/${kind}`, { method: 'POST', auth: false, body });
    setBusy(false);
    if (!result.ok) {
      setError(result.status === 429 ? 'Trop de demandes depuis cette adresse. Réessayez plus tard.' : getError(result));
      return;
    }
    setSuccess('Votre demande est en attente de validation. Vous recevrez un e-mail à l’adresse indiquée dès qu’elle aura été traitée (pensez à vérifier vos courriers indésirables).');
    setForm(initialEmployee);
    setAirport(null);
  }

  return (
    <PublicCard
      eyebrow="Créer un accès employé"
      title={`Demande de compte ${isCompany ? 'compagnie' : 'aéroport'}`}
      description="La demande sera examinée par l’administrateur avant l’activation du compte."
    >
      <FormResult error={error} success={success} />
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <Field id={`${kind}-nom`} label="Nom *" required maxLength={50} value={form.nom} onChange={(event) => update('nom', event.target.value)} />
        <Field id={`${kind}-prenom`} label="Prénom" maxLength={50} value={form.prenom} onChange={(event) => update('prenom', event.target.value)} />
        <Field className="sm:col-span-2" id={`${kind}-mail`} label="Adresse e-mail *" type="email" required maxLength={255} autoComplete="email" value={form.mail} onChange={(event) => update('mail', event.target.value)} />
        <Field className="sm:col-span-2" id={`${kind}-password`} label="Mot de passe *" type="password" required minLength={8} maxLength={200} autoComplete="new-password" value={form.mot_de_passe} onChange={(event) => update('mot_de_passe', event.target.value)} hint="8 caractères minimum." />
        <Field id={`${kind}-telephone`} label="Téléphone" type="tel" maxLength={20} autoComplete="tel" value={form.telephone} onChange={(event) => update('telephone', event.target.value)} />
        <Field id={`${kind}-birth`} label="Date de naissance" type="date" value={form.date_naissance} onChange={(event) => update('date_naissance', event.target.value)} />
        {isCompany ? (
          <Field
            className="sm:col-span-2"
            id="company-name"
            label="Nom de la compagnie *"
            required
            maxLength={100}
            value={form.nom_compagnie}
            onChange={(event) => update('nom_compagnie', event.target.value)}
            hint="Saisissez le nom exactement comme vos collègues (majuscules, accents, espaces) : il détermine les billets que vous partagez."
          />
        ) : (
          <>
            <Field id="airport-staff-number" label="Matricule *" type="number" min="1" max="2147483647" required value={form.matricule_aeroport} onChange={(event) => update('matricule_aeroport', event.target.value)} />
            <div className="sm:col-span-2">
              <AirportPicker id="airport-account-airport" label="Aéroport de rattachement *" value={airport} onChange={setAirport} publicSearch hint="Sélectionnez un résultat. Cet aéroport sera rattaché à votre compte." />
            </div>
          </>
        )}
        <div className="sm:col-span-2">
          <ExternalNote>En envoyant ce formulaire, vous confirmez avoir lu la <InlineLink to="/confidentialite">politique de confidentialité</InlineLink>. Les informations légales seront publiées après validation par le propriétaire.</ExternalNote>
        </div>
        <button className={`${primaryButton} sm:col-span-2`} disabled={busy || (!isCompany && !airport)}>{busy ? 'Envoi…' : 'Envoyer la demande'}</button>
      </form>
      <p className="mt-5 text-center text-sm text-muted"><InlineLink to="/connexion">Retour à la connexion</InlineLink></p>
    </PublicCard>
  );
}

export function CompanyRequestPage() {
  return <AccountRequestPage kind="compagnie" />;
}

export function AirportRequestPage() {
  return <AccountRequestPage kind="aeroport" />;
}

export function RequestChoicePage() {
  return (
    <PublicCard eyebrow="Accès employé" title="Demander un compte" description="Choisissez le type de compte correspondant à votre activité.">
      <div className="grid gap-3 sm:grid-cols-2">
        <Link className="rounded-xl border border-slate-200 p-4 transition hover:border-brand hover:bg-brand/5" to="/demander-un-compte/compagnie">
          <span className="block font-bold text-ink">Employé de compagnie</span><span className="mt-1 block text-sm text-muted">Créer et suivre des lots de billets.</span>
        </Link>
        <Link className="rounded-xl border border-slate-200 p-4 transition hover:border-brand hover:bg-brand/5" to="/demander-un-compte/aeroport">
          <span className="block font-bold text-ink">Employé d’aéroport</span><span className="mt-1 block text-sm text-muted">Examiner les vols liés à votre aéroport.</span>
        </Link>
      </div>
      <p className="mt-5 text-center text-sm text-muted"><InlineLink to="/connexion">Retour à la connexion</InlineLink></p>
    </PublicCard>
  );
}

export function ForgotPasswordPage() {
  const [mail, setMail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const result = await api('/mot-de-passe/oublie', { method: 'POST', auth: false, body: { mail: mail.trim() } });
    setBusy(false);
    if (!result.ok) {
      setError(result.status === 429 ? 'Trop de demandes. Réessayez plus tard.' : getError(result));
      return;
    }
    setSuccess('Si un compte existe pour cette adresse, un e-mail vient d’être envoyé.');
  }

  return (
    <PublicCard eyebrow="Récupération du compte" title="Mot de passe oublié" description="Nous vous enverrons un lien si un compte existe pour cette adresse.">
      <FormResult error={error} success={success} />
      <form className="space-y-4" onSubmit={submit}>
        <Field id="forgot-mail" label="Adresse e-mail" type="email" required maxLength={255} autoComplete="email" value={mail} onChange={(event) => setMail(event.target.value)} />
        <button className={`${primaryButton} w-full`} disabled={busy}>{busy ? 'Envoi…' : 'Envoyer le lien'}</button>
      </form>
      <p className="mt-5 text-center text-sm"><InlineLink to="/connexion">Retour à la connexion</InlineLink></p>
    </PublicCard>
  );
}

export function ResetPasswordPage() {
  const [token, setLocalToken] = useState('');
  const tokenRead = useRef(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (tokenRead.current) return;
    tokenRead.current = true;
    const params = new URLSearchParams(window.location.search);
    const resetToken = params.get('token') || '';
    setLocalToken(resetToken);
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (password !== confirmation) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setBusy(true);
    const result = await api('/mot-de-passe/reinitialiser', { method: 'POST', auth: false, body: { token, mot_de_passe: password } });
    setBusy(false);
    if (!result.ok) {
      setError(result.status === 429 ? 'Trop de tentatives. Réessayez plus tard.' : result.status === 400 ? 'Lien invalide ou expiré. Vous pouvez demander un nouveau lien.' : getError(result));
      return;
    }
    setSuccess('Mot de passe modifié. Vous allez être redirigé vers la connexion.');
    window.setTimeout(() => { window.location.assign('/connexion'); }, 1800);
  }

  return (
    <PublicCard eyebrow="Sécuriser le compte" title="Réinitialiser le mot de passe" description="Le lien est valable une heure et ne peut être utilisé qu’une seule fois.">
      <FormResult error={!token ? 'Lien invalide. Demandez un nouveau lien de réinitialisation.' : error} success={success} />
      {token && !success && <form className="space-y-4" onSubmit={submit}>
        <Field id="reset-password" label="Nouveau mot de passe" type="password" required minLength={8} maxLength={200} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        <Field id="reset-confirm" label="Confirmer le mot de passe" type="password" required minLength={8} maxLength={200} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
        <button className={`${primaryButton} w-full`} disabled={busy}>{busy ? 'Modification…' : 'Réinitialiser'}</button>
      </form>}
      <p className="mt-5 text-center text-sm"><InlineLink to="/mot-de-passe-oublie">Demander un nouveau lien</InlineLink></p>
    </PublicCard>
  );
}

export function LegalPage({ title }) {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight text-ink">{title}</h1>
      <Panel className="mt-6">
        <p className="text-sm leading-7 text-muted">Le contenu de cette page doit être fourni et validé par le propriétaire du service avant la mise en production.</p>
      </Panel>
    </div>
  );
}
