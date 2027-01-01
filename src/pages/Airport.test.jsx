import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('Airport', () => {
  it('demande une confirmation pour valider, refuser et annuler', () => {
    const source = fs.readFileSync('src/pages/Airport.jsx', 'utf8');
    expect(source.match(/window\.confirm/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it('refuse un motif de plus de 500 caractères', () => {
    const source = fs.readFileSync('src/pages/Airport.jsx', 'utf8');
    expect(source).toContain('motive.length > 500');
  });

  it('distingue le rôle départ et arrivée dans les messages', () => {
    const source = fs.readFileSync('src/pages/Airport.jsx', 'utf8');
    expect(source).toContain('role_aeroport');
    expect(source).toContain('billets_en_vente');
  });
});
