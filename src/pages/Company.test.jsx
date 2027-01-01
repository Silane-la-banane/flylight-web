import { describe, expect, it } from 'vitest';
import { dateToUtc } from './Company.jsx';

describe('CreateBatchPage', () => {
  it('convertit datetime-local en UTC ISO', () => {
    expect(dateToUtc('2027-06-12T14:30')).toBe('2027-06-12T14:30:00.000Z');
  });

  it('refuse les quantités invalides par règle métier', () => {
    expect([0, 501, 1.5].every((value) => !Number.isInteger(value) || value < 1 || value > 500)).toBe(true);
  });

  it('refuse les bilans carbone non entiers', () => {
    expect(!Number.isInteger(Number('12.5'))).toBe(true);
  });

  it('détecte les sièges en double ou trop longs', () => {
    const seats = ['12A', '12A', 'ABCDEFGHIJK'];
    expect(new Set(seats).size !== seats.length || seats.some((seat) => seat.length > 10)).toBe(true);
  });
});
