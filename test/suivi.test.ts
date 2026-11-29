import { describe, expect, it } from 'vitest';
import { aRelancer, etatAffiche, nouvelleVersion, prochainNumero, signer, type Devis } from '../src/moteur/suivi';

const jour = (s: string) => new Date(s + 'T10:00:00Z');
const base = (p: Partial<Devis> = {}): Devis => ({
  numero: 'DV-2026-0007', cree: '2026-12-01T09:00:00Z',
  client: { nom: 'Mme Alaoui', telephone: '0612345678', adresse: 'Rabat', ice: null },
  lignes: [{ libelle: 'Peinture', unite: 'm²', quantite: 4000, prix: 4500 }],
  reglages: { tva: 20, acompte: 30, validiteJours: 30 },
  etat: 'envoye', envoyeLe: '2026-12-01T09:30:00Z', relances: [], signature: null, remplace: null, ...p,
});
const SIG = { nom: 'Fatima Alaoui', le: '2026-12-02T11:00:00Z', png: new Uint8Array([137, 80, 78, 71]) };

describe('prochainNumero', () => {
  it('continu, sur 4 chiffres', () => {
    expect(prochainNumero(2026, 0)).toEqual({ numero: 'DV-2026-0001', compteur: 1 });
    expect(prochainNumero(2026, 41)).toEqual({ numero: 'DV-2026-0042', compteur: 42 });
    expect(prochainNumero(2027, 9999)).toEqual({ numero: 'DV-2027-10000', compteur: 10000 });
  });
});

describe('aRelancer', () => {
  it('rien avant 3 jours, J3 à 3 jours, J7 à 7 jours', () => {
    expect(aRelancer(base(), jour('2026-12-03'))).toBeNull();
    expect(aRelancer(base(), jour('2026-12-04'))).toBe('J3');
    expect(aRelancer(base(), jour('2026-12-08'))).toBe('J7');
  });
  it('une relance faite à J3 éteint l\'alerte jusqu\'à J7', () => {
    const d = base({ relances: ['2026-12-04T12:00:00Z'] });
    expect(aRelancer(d, jour('2026-12-06'))).toBeNull();
    expect(aRelancer(d, jour('2026-12-08'))).toBe('J7');
    expect(aRelancer({ ...d, relances: [...d.relances, '2026-12-08T12:00:00Z'] }, jour('2026-12-20'))).toBeNull();
  });
  it('jamais pour un devis accepté, refusé ou brouillon', () => {
    for (const etat of ['accepte', 'refuse', 'brouillon'] as const) expect(aRelancer(base({ etat }), jour('2026-12-09'))).toBeNull();
  });
  it('jamais pour un devis expiré', () => {
    expect(aRelancer(base(), jour('2027-01-05'))).toBeNull();
  });
});

describe('etatAffiche', () => {
  it('expire après la validité (30 jours après la création)', () => {
    expect(etatAffiche(base(), jour('2026-12-31'))).toBe('envoye');
    expect(etatAffiche(base(), jour('2027-01-01'))).toBe('expire');
  });
  it('un devis accepté n\'expire pas', () => {
    expect(etatAffiche(base({ etat: 'accepte' }), jour('2027-06-01'))).toBe('accepte');
  });
});

describe('signer et nouvelleVersion', () => {
  it('signer accepte le devis et garde la signature', () => {
    const s = signer(base(), SIG);
    expect(s.etat).toBe('accepte');
    expect(s.signature).toEqual(SIG);
  });
  it('signer un devis déjà signé lève', () => {
    expect(() => signer(signer(base(), SIG), SIG)).toThrow();
  });
  it('signer un devis sans ligne valable lève', () => {
    expect(() => signer(base({ lignes: [] }), SIG)).toThrow();
  });
  it('nouvelleVersion : nouveau numéro, mêmes lignes, brouillon, plus de signature, remplace l\'ancien', () => {
    const v = nouvelleVersion(signer(base(), SIG), 'DV-2026-0008');
    expect(v).toMatchObject({ numero: 'DV-2026-0008', etat: 'brouillon', signature: null, envoyeLe: null, relances: [], remplace: 'DV-2026-0007' });
    expect(v.lignes).toEqual(base().lignes);
  });
});
