/** Les états sont des marques de crayon, jamais une couleur seule : pointillé, trait, coche, barre, sablier. */
import { s } from './dom';
import type { Etat } from '../moteur/suivi';

export const LIBELLE_ETAT: Record<Etat, string> = {
  brouillon: 'brouillon', envoye: 'envoyé', accepte: 'accepté', refuse: 'refusé', expire: 'expiré',
};

export function marque(e: Etat): SVGElement {
  const g = s('svg', { viewBox: '0 0 28 28', width: 28, height: 28, class: `marque marque-${e}`, role: 'img', 'aria-label': LIBELLE_ETAT[e] });
  const trait = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.75, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  if (e === 'brouillon') g.append(s('circle', { cx: 14, cy: 14, r: 10, ...trait, 'stroke-dasharray': '2.5 3' }));
  if (e === 'envoye') g.append(s('circle', { cx: 14, cy: 14, r: 10, ...trait }), s('path', { d: 'M9 14h10M15 10l4 4-4 4', ...trait }));
  if (e === 'accepte') g.append(s('circle', { cx: 14, cy: 14, r: 10, fill: 'currentColor' }), s('path', { d: 'M9 14.5l3.2 3.2L19 11', fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  if (e === 'refuse') g.append(s('circle', { cx: 14, cy: 14, r: 10, ...trait }), s('path', { d: 'M7 21L21 7', ...trait }));
  if (e === 'expire') g.append(s('circle', { cx: 14, cy: 14, r: 10, ...trait }), s('path', { d: 'M14 8v6l4 2', ...trait }));
  return g;
}
