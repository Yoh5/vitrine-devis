/** Le calepinage : une surface tracée à partir de ses deux cotes, en centièmes de mètre. */

/** longueur × largeur (centièmes de m) → surface en centièmes de m², arrondie au centième. */
export function surface(longueur: number, largeur: number): number {
  return Math.round((longueur * largeur) / 100);
}

/**
 * « Pose de carrelage au sol — 450 × 540 cm » : les cotes restent lisibles sur le PDF, en centimètres ENTIERS.
 * Écrites « 4,50 × 5,40 m », un lecteur de factures (Pointage) prendrait « 5,40 » pour un montant, et la fin d'un
 * libellé coupé deviendrait une ligne fantôme (trouvé par test le 30/11).
 */
export function libelleCote(libelle: string, longueur: number, largeur: number): string {
  return `${libelle} — ${longueur} × ${largeur} cm`;
}
