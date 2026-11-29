/** Numéros de devis, états, relances, signature. Les dates sont des chaînes ISO ; on compte en jours CALENDAIRES (UTC). */
import { lignesValides, type LigneDevis, type Reglages } from './devis';

export type Etat = 'brouillon' | 'envoye' | 'accepte' | 'refuse' | 'expire';
export type Signature = { nom: string; le: string; png: Uint8Array };
export type Client = { nom: string; telephone: string; adresse: string; ice: string | null };
export type Devis = {
  numero: string; cree: string; client: Client; lignes: LigneDevis[]; reglages: Reglages; etat: Etat;
  envoyeLe: string | null; relances: string[]; signature: Signature | null; remplace: string | null;
};

export const RELANCE_J3 = 3;
export const RELANCE_J7 = 7;

const JOUR = 86_400_000;
/** Jours calendaires (UTC) entre deux instants. */
export function joursEntre(debut: string | Date, fin: string | Date): number {
  const j = (d: string | Date) => Math.floor(new Date(d).getTime() / JOUR);
  return j(fin) - j(debut);
}

export function prochainNumero(annee: number, dernier: number): { numero: string; compteur: number } {
  const compteur = dernier + 1;
  return { numero: `DV-${annee}-${String(compteur).padStart(4, '0')}`, compteur };
}

export function etatAffiche(d: Devis, maintenant: Date): Etat {
  if ((d.etat === 'envoye' || d.etat === 'brouillon') && joursEntre(d.cree, maintenant) > d.reglages.validiteJours) return 'expire';
  return d.etat;
}

export function aRelancer(d: Devis, maintenant: Date): 'J3' | 'J7' | null {
  if (etatAffiche(d, maintenant) !== 'envoye' || !d.envoyeLe) return null;
  const j = joursEntre(d.envoyeLe, maintenant);
  if (j >= RELANCE_J7 && d.relances.length < 2) return 'J7';
  if (j >= RELANCE_J3 && d.relances.length < 1) return 'J3';
  return null;
}

export function signer(d: Devis, s: Signature): Devis {
  if (d.signature) throw new Error(`le devis ${d.numero} est déjà signé`);
  if (lignesValides(d.lignes).length === 0) throw new Error(`le devis ${d.numero} n'a aucune ligne`);
  return { ...d, etat: 'accepte', signature: s };
}

export function nouvelleVersion(d: Devis, numero: string): Devis {
  return {
    ...d, numero, cree: new Date().toISOString(), lignes: d.lignes.map((l) => ({ ...l })),
    etat: 'brouillon', envoyeLe: null, relances: [], signature: null, remplace: d.numero,
  };
}
