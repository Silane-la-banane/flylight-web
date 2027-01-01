import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiMock = vi.fn();
const authValue = {
  user: {
    id_utilisateur: 1,
    nom: 'Dupont',
    prenom: 'Alice',
    mail: 'alice@example.com',
    telephone: '',
    date_naissance: '1990-01-01',
    nom_compagnie: 'Air Test',
  },
  updateUser: vi.fn(),
  startSession: vi.fn(),
  clearSession: vi.fn(),
};

vi.mock('../auth.jsx', () => ({ useAuth: () => authValue }));
vi.mock('../api.js', () => ({
  api: (...args) => apiMock(...args),
  getError: (_result, fallback) => fallback || 'Erreur',
}));

import { ProfilePage } from './Profile.jsx';

beforeEach(() => {
  apiMock.mockReset();
  apiMock.mockResolvedValue({ ok: true, status: 200, data: {} });
});

describe('ProfilePage', () => {
  it('affiche les informations personnelles et professionnelles', () => {
    render(<MemoryRouter><ProfilePage /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Mon profil' })).toBeInTheDocument();
    expect(screen.getByDisplayValue('Dupont')).toBeInTheDocument();
    expect(screen.getByText('Air Test')).toBeInTheDocument();
  });

  it('affiche les champs de suppression du compte', () => {
    render(<MemoryRouter><ProfilePage /></MemoryRouter>);
    expect(screen.getByLabelText('Confirmez votre mot de passe')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Supprimer le compte' })).toBeInTheDocument();
  });
});
