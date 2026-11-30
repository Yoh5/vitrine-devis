/**
 * Le dessin à l'échelle d'une quantité, comme une fiche technique : un rectangle (surface) ou un segment (longueur),
 * avec ses lignes de cote fléchées et leurs valeurs. C'est la signature de Souche.
 */
import { s } from './dom';

const m = (c: number) => (c / 100).toFixed(2).replace('.', ',');

function cote(x1: number, y1: number, x2: number, y2: number, texte: string, horizontale: boolean): SVGElement {
  const fleche = 5;
  const g = s('g', { class: 'cote' });
  g.append(s('line', { x1, y1, x2, y2 }));
  if (horizontale) {
    g.append(s('path', { d: `M${x1 + fleche} ${y1 - 3}L${x1} ${y1}L${x1 + fleche} ${y1 + 3}M${x2 - fleche} ${y2 - 3}L${x2} ${y2}L${x2 - fleche} ${y2 + 3}` }));
    g.append(s('line', { x1, y1: y1 - 6, x2: x1, y2: y1 + 6, class: 'cote-attache' }));
    g.append(s('line', { x1: x2, y1: y2 - 6, x2, y2: y2 + 6, class: 'cote-attache' }));
    g.append(s('text', { x: (x1 + x2) / 2, y: y1 - 7, 'text-anchor': 'middle' }, texte));
  } else {
    g.append(s('path', { d: `M${x1 - 3} ${y1 + fleche}L${x1} ${y1}L${x1 + 3} ${y1 + fleche}M${x2 - 3} ${y2 - fleche}L${x2} ${y2}L${x2 + 3} ${y2 - fleche}` }));
    g.append(s('line', { x1: x1 - 6, y1, x2: x1 + 6, y2: y1, class: 'cote-attache' }));
    g.append(s('line', { x1: x2 - 6, y1: y2, x2: x2 + 6, y2, class: 'cote-attache' }));
    g.append(s('text', { x: x1 + 9, y: (y1 + y2) / 2 + 4 }, texte));
  }
  return g;
}

/** Rectangle longueur × largeur (centièmes de m) tenant dans largeurMax × hauteurMax, avec ses cotes et sa surface. */
export function dessinSurface(longueur: number, largeur: number, aire: number, opts: { largeurMax?: number; hauteurMax?: number; mini?: boolean } = {}): SVGElement {
  const W = opts.largeurMax ?? 300, H = opts.hauteurMax ?? 200;
  const marge = opts.mini ? 6 : 34;
  const L = Math.max(longueur, 1), l = Math.max(largeur, 1);
  const echelle = Math.min((W - marge * 2) / L, (H - marge * 2) / l);
  const w = Math.max(L * echelle, 4), hh = Math.max(l * echelle, 4);
  const x = opts.mini ? (W - w) / 2 : marge, y = opts.mini ? (H - hh) / 2 : marge;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'calepinage' + (opts.mini ? ' calepinage-mini' : ''), role: 'img',
    'aria-label': `Surface de ${m(longueur)} mètres sur ${m(largeur)} mètres, soit ${m(aire)} mètres carrés` });
  // le quadrillé ne décore pas : un carreau = la même maille réelle dans les deux sens
  const pas = echelle * 50;   // carreau de 50 cm
  const grille = s('g', { class: 'calepinage-grille' });
  if (pas >= 6 && !opts.mini) {
    for (let gx = x + pas; gx < x + w - 0.5; gx += pas) grille.append(s('line', { x1: gx, y1: y, x2: gx, y2: y + hh }));
    for (let gy = y + pas; gy < y + hh - 0.5; gy += pas) grille.append(s('line', { x1: x, y1: gy, x2: x + w, y2: gy }));
  }
  svg.append(s('rect', { x, y, width: w, height: hh, class: 'calepinage-piece' }), grille);
  if (!opts.mini) {
    svg.append(cote(x, y - 14, x + w, y - 14, `${m(longueur)} m`, true));
    svg.append(cote(x + w + 14, y, x + w + 14, y + hh, `${m(largeur)} m`, false));
    svg.append(s('text', { x: x + w / 2, y: y + hh / 2 + 6, 'text-anchor': 'middle', class: 'calepinage-aire' }, `${m(aire)} m²`));
  }
  return svg;
}

/** Segment d'une longueur (ml) avec sa cote. */
export function dessinLongueur(longueur: number, opts: { largeurMax?: number } = {}): SVGElement {
  const W = opts.largeurMax ?? 300, H = 90, marge = 24;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'calepinage', role: 'img', 'aria-label': `Longueur de ${m(longueur)} mètres` });
  svg.append(s('line', { x1: marge, y1: 58, x2: W - marge, y2: 58, class: 'calepinage-trait' }));
  svg.append(cote(marge, 34, W - marge, 34, `${m(longueur)} m`, true));
  return svg;
}
