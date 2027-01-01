import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let authValue;
vi.mock('./auth.jsx', async () => {
  const actual = await vi.importActual('./auth.jsx');
  return { ...actual, useAuth: () => authValue };
});

import { RequireEmployee, RequireRole } from './App.jsx';

beforeEach(() => {
  authValue = { status: 'anonymous', role: null, notice: '', retrySession: vi.fn() };
});

describe('gardes de routes', () => {
  it('RequireEmployee redirige vers la connexion sans session', () => {
    render(<MemoryRouter initialEntries={['/profil']}><Routes><Route path="/profil" element={<RequireEmployee><p>Profil</p></RequireEmployee>} /><Route path="/connexion" element={<p>Connexion</p>} /></Routes></MemoryRouter>);
    expect(screen.getByText('Connexion')).toBeInTheDocument();
  });

  it('RequireRole empêche un employé de compagnie d’ouvrir l’aéroport', () => {
    authValue = { status: 'authenticated', role: 'compagnie', notice: '', retrySession: vi.fn() };
    render(<MemoryRouter initialEntries={['/aeroport']}><Routes><Route path="/aeroport" element={<RequireRole requiredRole="aeroport"><p>Aéroport</p></RequireRole>} /><Route path="/compagnie" element={<p>Compagnie</p>} /></Routes></MemoryRouter>);
    expect(screen.getByText('Compagnie')).toBeInTheDocument();
  });

  it('RequireRole empêche un employé d’aéroport d’ouvrir la compagnie', () => {
    authValue = { status: 'authenticated', role: 'aeroport', notice: '', retrySession: vi.fn() };
    render(<MemoryRouter initialEntries={['/compagnie']}><Routes><Route path="/compagnie" element={<RequireRole requiredRole="compagnie"><p>Compagnie</p></RequireRole>} /><Route path="/aeroport" element={<p>Aéroport</p>} /></Routes></MemoryRouter>);
    expect(screen.getByText('Aéroport')).toBeInTheDocument();
  });
});
