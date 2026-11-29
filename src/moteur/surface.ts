/** Le calepinage : une surface tracée à partir de ses deux cotes, en centièmes de mètre. */

/** longueur × largeur (centièmes de m) → surface en centièmes de m², arrondie au centième. */
export function surface(longueur: number, largeur: number): number {
  return Math.round((longueur * largeur) / 100);
}

const m = (c: number) => (c / 100).toFixed(2).replace('.', ',');

/** « Pose de carrelage au sol — 4,50 × 5,40 m » : les cotes restent lisibles sur le PDF. */
export function libelleCote(libelle: string, longueur: number, largeur: number): string {
  return `${libelle} — ${m(longueur)} × ${m(largeur)} m`;
}
