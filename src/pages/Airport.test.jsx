import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AirportFlightCard, validateRefusalReason } from './Airport.jsx';

const flight = {
  id_billet_reference: 'flight-1',
  iata_depart: 'CDG',
  iata_arrivee: 'JFK',
  ville_depart: 'Paris',
  ville_arrivee: 'New York',
  date_heure_depart: '2027-06-12T14:30:00Z',
  date_heure_arrivee: '2027-06-12T16:30:00Z',
  role_aeroport: 'depart',
  billets_total: 100,
  billets_vendus: 20,
  billets_a_traiter: 100,
};

describe('Airport', () => {
  it('déclenche l’action valider depuis la carte', () => {
    const onAction = vi.fn();
    render(<AirportFlightCard flight={flight} activeTab="en_attente" onAction={onAction} busy={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(onAction).toHaveBeenCalledWith('valider', flight);
  });

  it('affiche les actions valider, refuser et annuler selon l’état', () => {
    const onAction = vi.fn();
    const { rerender } = render(<AirportFlightCard flight={flight} activeTab="en_attente" onAction={onAction} busy={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    fireEvent.click(screen.getByRole('button', { name: 'Refuser' }));
    expect(onAction).toHaveBeenCalledTimes(2);

    rerender(<AirportFlightCard flight={{ ...flight, date_heure_depart: '2099-06-12T14:30:00Z' }} activeTab="valide" onAction={onAction} busy={false} />);
    expect(screen.getByRole('button', { name: 'Annuler le vol' })).toBeInTheDocument();
  });

  it('teste la règle réelle du motif de refus', () => {
    expect(validateRefusalReason('motif'.repeat(101))).toContain('500 caractères');
    expect(validateRefusalReason('Motif accepté')).toBe('');
    expect(validateRefusalReason(null)).toBeNull();
  });
});
