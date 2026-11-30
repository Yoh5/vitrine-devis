/** Calcul du devis : centimes et centièmes entiers ; arrondi au centime le plus proche (demi vers le haut). */

export type Unite = 'm²' | 'ml' | 'u' | 'forfait' | 'h';
export type Poste = { id: string; metier: string; libelle: string; unite: Unite; prix: number; fournitures: boolean };
/** quantite en centièmes, prix en centimes */
export type LigneDevis = { libelle: string; unite: Unite; quantite: number; prix: number; cotes?: [number, number] };
/** tva null = artisan non assujetti à la TVA */
export type Reglages = { tva: 20 | null; acompte: number; validiteJours: number };
export type Totaux = { lignes: number[]; ht: number; tva: number; ttc: number; acompte: number };

const montant = (l: LigneDevis) => Math.round((l.quantite * l.prix) / 100);

/** Une quantité n'entre dans le devis que si elle ET son montant sont positifs (0,05 × 0,05 m donne 0 m²). */
export function quantiteRetenue(quantite: number, prix: number): boolean {
  return quantite > 0 && Math.round((quantite * prix) / 100) > 0;
}

export function lignesValides(lignes: LigneDevis[]): LigneDevis[] {
  return lignes.filter((l) => l.libelle.trim() !== '' && montant(l) > 0);
}

export function totaux(lignes: LigneDevis[], r: Reglages): Totaux {
  const ls = lignes.map(montant);
  const ht = ls.reduce((a, b) => a + b, 0);
  const tva = r.tva === null ? 0 : Math.round((ht * r.tva) / 100);
  const ttc = ht + tva;
  return { lignes: ls, ht, tva, ttc, acompte: Math.round((ttc * r.acompte) / 100) };
}
