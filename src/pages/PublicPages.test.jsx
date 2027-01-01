import fs from 'node:fs';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../auth.jsx', () => ({ useAuth: () => ({ status: 'anonymous', role: null, notice: '', setNotice: vi.fn() }) }));

import { ResetPasswordPage } from './PublicPages.jsx';

describe('PublicPages', () => {
  it('retire le jeton de l’URL après lecture', () => {
    window.history.replaceState(null, '', '/reinitialiser-mot-de-passe?token=secret-test');
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    render(<MemoryRouter><ResetPasswordPage /></MemoryRouter>);
    expect(replaceSpy).toHaveBeenCalledWith(null, '', '/reinitialiser-mot-de-passe');
  });

  it('contient les champs attendus pour les deux demandes de compte', () => {
    const source = fs.readFileSync('src/pages/PublicPages.jsx', 'utf8');
    expect(source).toContain('body.nom_compagnie');
    expect(source).toContain('body.matricule_aeroport');
    expect(source).toContain('body.iata_aeroport');
  });
});
