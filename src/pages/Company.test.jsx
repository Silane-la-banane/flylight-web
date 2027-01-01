import { describe, expect, it } from 'vitest';
import { dateToUtc, validateBatchCarbon, validateBatchQuantity, validateBatchSeats } from './Company.jsx';

describe('CreateBatchPage', () => {
  it('convertit datetime-local en UTC ISO', () => {
    expect(dateToUtc('2027-06-12T14:30')).toBe('2027-06-12T14:30:00.000Z');
  });

  it('refuse les quantités invalides par règle métier', () => {
    expect(validateBatchQuantity(0)).toBe(false);
    expect(validateBatchQuantity(501)).toBe(false);
    expect(validateBatchQuantity(1.5)).toBe(false);
    expect(validateBatchQuantity(1)).toBe(true);
    expect(validateBatchQuantity(500)).toBe(true);
  });

  it('refuse les bilans carbone non entiers', () => {
    expect(validateBatchCarbon('12.5')).toBe(false);
    expect(validateBatchCarbon('-1')).toBe(false);
    expect(validateBatchCarbon('12')).toBe(true);
  });

  it('détecte les sièges en double ou trop longs', () => {
    expect(validateBatchSeats(['12A', '12A'])).toBe(false);
    expect(validateBatchSeats(['ABCDEFGHIJK'])).toBe(false);
    expect(validateBatchSeats(['12A', '12B'])).toBe(true);
  });
});
