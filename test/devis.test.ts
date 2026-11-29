import { describe, expect, it } from 'vitest';
import { lignesValides, totaux, type LigneDevis, type Reglages } from '../src/moteur/devis';

const R: Reglages = { tva: 20, acompte: 30, validiteJours: 30 };
const L = (libelle: string, quantite: number, prix: number): LigneDevis => ({ libelle, unite: 'u', quantite, prix });

describe('totaux', () => {
  it('ligne : 24,50 m² × 120,00 DH = 2 940,00', () => {
    expect(totaux([{ libelle: 'Pose de carrelage', unite: 'm²', quantite: 2450, prix: 12000 }], R).lignes).toEqual([294000]);
  });
  it('devis de trois lignes', () => {
    const t = totaux([L('a', 2450, 12000), L('b', 300, 69000), L('c', 4000, 1850)], R);
    expect(t).toEqual({ lignes: [294000, 207000, 74000], ht: 575000, tva: 115000, ttc: 690000, acompte: 207000 });
  });
  it('non assujetti : pas de TVA, TTC = HT', () => {
    const t = totaux([L('a', 2450, 12000)], { ...R, tva: null });
    expect(t.tva).toBe(0);
    expect(t.ttc).toBe(t.ht);
  });
  it('0,33 u × 10,00 = 3,30', () => {
    expect(totaux([L('a', 33, 1000)], R).lignes).toEqual([330]);
  });
  it('arrondi : 0,33 × 3,05 = 1,0065 → 1,01', () => {
    expect(totaux([L('a', 33, 305)], R).lignes).toEqual([101]);
  });
  it('la TVA est calculée sur le total HT, pas ligne par ligne', () => {
    // trois lignes à 0,03 : TVA par ligne = 3 × 0,01 = 0,03 ; sur le total 0,09 × 20 % = 0,018 → 0,02
    const t = totaux([L('a', 100, 3), L('b', 100, 3), L('c', 100, 3)], R);
    expect(t.ht).toBe(9);
    expect(t.tva).toBe(2);
  });
  it('devis vide : tout à zéro', () => {
    expect(totaux([], R)).toEqual({ lignes: [], ht: 0, tva: 0, ttc: 0, acompte: 0 });
  });
});

describe('lignesValides', () => {
  it('retire les lignes sans libellé et les lignes à zéro', () => {
    const v = lignesValides([L('bonne', 100, 1000), L('   ', 100, 1000), L('nulle', 0, 1000), L('gratuite', 100, 0)]);
    expect(v.map((l) => l.libelle)).toEqual(['bonne']);
  });
});
