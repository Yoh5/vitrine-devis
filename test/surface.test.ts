import { describe, expect, it } from 'vitest';
import { libelleCote, surface } from '../src/moteur/surface';

describe('surface à partir des cotes (centièmes)', () => {
  it('4,50 × 5,40 = 24,30 m²', () => expect(surface(450, 540)).toBe(2430));
  it('arrondi au centième : 3,33 × 3,33 = 11,0889 → 11,09', () => expect(surface(333, 333)).toBe(1109));
  it('une cote nulle donne zéro', () => expect(surface(0, 540)).toBe(0));
});

describe('libellé avec ses cotes', () => {
  it('ajoute les dimensions au libellé du poste', () => {
    // en centimètres entiers : un « 5,40 » serait lu comme un montant par un lecteur de factures (Pointage)
    expect(libelleCote('Pose de carrelage au sol', 450, 540)).toBe('Pose de carrelage au sol — 450 × 540 cm');
  });
});
