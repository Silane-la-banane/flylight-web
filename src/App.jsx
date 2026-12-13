import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api } from './api.js';
import { AuthProvider, useAuth } from './auth.jsx';
import { Alert, Loading, secondaryButton } from './shared.jsx';
import { AirportWorkspace } from './pages/Airport.jsx';
import { CompanyDashboard, CompanyTicketDetailPage, CompanyTicketsPage, CreateBatchPage } from './pages/Company.jsx';
import {
  AirportRequestPage, CompanyRequestPage, ForgotPasswordPage, LegalPage,
  LoginPage, RequestChoicePage, ResetPasswordPage,
} from './pages/PublicPages.jsx';
import { ProfilePage } from './pages/Profile.jsx';

function SiteLayout() {
  const { status, user, role, clearSession, notice } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  async function logout() {
    try {
      await api('/logout', { method: 'POST' });
    } finally {
      clearSession();
      navigate('/connexion', { replace: true });
    }
  }

  const employeeHome = role === 'compagnie' ? '/compagnie' : '/aeroport';
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link to={role ? employeeHome : '/connexion'} className="flex items-center gap-3" aria-label="FlyLights, accueil">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-lg font-black text-white">F</span>
            <span><span className="block text-lg font-extrabold tracking-tight text-ink">FlyLights</span><span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Espace employés</span></span>
          </Link>
          {status === 'authenticated' ? (
            <div className="flex flex-wrap items-center gap-2 sm:gap-4">
              <nav className="flex flex-wrap items-center gap-1 text-sm" aria-label="Navigation principale">
                {role === 'compagnie'
                  ? <><NavLink to="/compagnie" active={location.pathname === '/compagnie'}>Tableau de bord</NavLink><NavLink to="/compagnie/billets" active={location.pathname.startsWith('/compagnie/billets')}>Billets</NavLink><NavLink to="/compagnie/nouveau-lot" active={location.pathname.startsWith('/compagnie/nouveau-lot')}>Nouveau lot</NavLink></>
                  : <NavLink to="/aeroport" active={location.pathname.startsWith('/aeroport')}>Contrôle des vols</NavLink>}
                <NavLink to="/profil" active={location.pathname === '/profil'}>Mon profil</NavLink>
              </nav>
              <div className="hidden border-l border-slate-200 pl-4 text-right text-xs sm:block">
                <p className="font-semibold text-ink">{[user?.prenom, user?.nom].filter(Boolean).join(' ') || user?.mail}</p>
                <p className="text-muted">{role === 'compagnie' ? user?.nom_compagnie : `Aéroport ${user?.iata_aeroport}`}</p>
              </div>
              <button type="button" className={secondaryButton} onClick={logout}>Se déconnecter</button>
            </div>
          ) : <Link to="/connexion" className="text-sm font-semibold text-brand hover:underline">Connexion</Link>}
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {status === 'anonymous' && notice && location.pathname !== '/connexion' && <Alert kind="info" className="mb-5">{notice}</Alert>}
        <Routes>
          <Route path="/" element={<Navigate to={status === 'authenticated' ? employeeHome : '/connexion'} replace />} />
          <Route path="/connexion" element={<LoginPage />} />
          <Route path="/demander-un-compte" element={<RequestChoicePage />} />
          <Route path="/demander-un-compte/compagnie" element={<CompanyRequestPage />} />
          <Route path="/demander-un-compte/aeroport" element={<AirportRequestPage />} />
          <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
          <Route path="/reinitialiser-mot-de-passe" element={<ResetPasswordPage />} />
          <Route path="/mentions-legales" element={<LegalPage title="Mentions légales" />} />
          <Route path="/conditions-utilisation" element={<LegalPage title="Conditions d’utilisation" />} />
          <Route path="/confidentialite" element={<LegalPage title="Politique de confidentialité" />} />
          <Route path="/assistance" element={<LegalPage title="Assistance" />} />
          <Route path="/profil" element={<RequireEmployee><ProfilePage /></RequireEmployee>} />
          <Route path="/compagnie" element={<RequireRole role="compagnie"><CompanyDashboard /></RequireRole>} />
          <Route path="/compagnie/nouveau-lot" element={<RequireRole role="compagnie"><CreateBatchPage /></RequireRole>} />
          <Route path="/compagnie/billets/:id" element={<RequireRole role="compagnie"><CompanyTicketDetailPage /></RequireRole>} />
          <Route path="/compagnie/billets" element={<RequireRole role="compagnie"><CompanyTicketsPage /></RequireRole>} />
          <Route path="/aeroport" element={<RequireRole role="aeroport"><AirportWorkspace /></RequireRole>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 px-4 py-5 text-xs text-muted sm:px-6 lg:px-8">
          <span>© FlyLights · Espace réservé aux employés</span>
          <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Informations et assistance">
            <Link className="hover:text-brand" to="/mentions-legales">Mentions légales</Link>
            <Link className="hover:text-brand" to="/conditions-utilisation">Conditions d’utilisation</Link>
            <Link className="hover:text-brand" to="/confidentialite">Confidentialité</Link>
            <Link className="hover:text-brand" to="/assistance">Assistance</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function NavLink({ to, active, children }) {
  return <Link to={to} aria-current={active ? 'page' : undefined} className={`rounded-lg px-3 py-2 font-semibold transition ${active ? 'bg-brand/10 text-brand' : 'text-slate-600 hover:bg-slate-100 hover:text-ink'}`}>{children}</Link>;
}

function RequireEmployee({ children }) {
  const { status, notice, retrySession } = useAuth();
  if (status === 'loading') return <Loading label="Vérification de la session…" />;
  if (status === 'unavailable') return <Unavailable retry={retrySession} />;
  if (status !== 'authenticated') return <Navigate to="/connexion" replace state={{ message: notice }} />;
  return children;
}

function RequireRole({ role, children }) {
  const { status, role: currentRole, notice, retrySession } = useAuth();
  if (status === 'loading') return <Loading label="Vérification de la session…" />;
  if (status === 'unavailable') return <Unavailable retry={retrySession} />;
  if (status !== 'authenticated') return <Navigate to="/connexion" replace state={{ message: notice }} />;
  if (currentRole !== role) return <Navigate to={currentRole === 'compagnie' ? '/compagnie' : '/aeroport'} replace />;
  return children;
}

function Unavailable({ retry }) {
  return <div className="mx-auto max-w-lg"><Alert>Le service d’authentification est momentanément indisponible. Votre session n’a pas été supprimée.</Alert><button type="button" className={`${secondaryButton} mt-4`} onClick={retry}>Réessayer</button></div>;
}

function NotFound() {
  return <div className="mx-auto max-w-lg text-center"><h1 className="text-3xl font-bold text-ink">Page introuvable</h1><p className="mt-2 text-sm text-muted">Cette adresse ne correspond à aucune page FlyLights.</p><Link className="mt-5 inline-block font-semibold text-brand" to="/connexion">Retour à l’accueil</Link></div>;
}

export default function App() {
  return <AuthProvider><SiteLayout /></AuthProvider>;
}
