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

/**
 * Première relance à J+3 après l'envoi (message « J7 » si elle n'arrive qu'à J+7) ; la seconde, à J+7 ET au moins
 * 4 jours après la première : une relance faite tard ne déclenche pas d'alerte le lendemain.
 */
export function aRelancer(d: Devis, maintenant: Date): 'J3' | 'J7' | null {
  if (etatAffiche(d, maintenant) !== 'envoye' || !d.envoyeLe) return null;
  const j = joursEntre(d.envoyeLe, maintenant);
  if (d.relances.length === 0) return j >= RELANCE_J7 ? 'J7' : j >= RELANCE_J3 ? 'J3' : null;
  if (d.relances.length === 1) {
    const depuis = joursEntre(d.relances[0], maintenant);
    return j >= RELANCE_J7 && depuis >= RELANCE_J7 - RELANCE_J3 ? 'J7' : null;
  }
  return null;
}

/** Seul un brouillon non signé se modifie sous son numéro ; un devis envoyé, accepté ou refusé passe par une nouvelle version. */
export function modifiable(d: Devis): boolean {
  return d.etat === 'brouillon' && d.signature === null;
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
