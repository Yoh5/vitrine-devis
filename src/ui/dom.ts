/** Construction du DOM sans innerHTML : tout texte saisi par l'artisan reste du texte. */

type Enfant = Node | string | number | null | undefined | false;
type Attrs = Record<string, unknown>;

const PROPRIETES = new Set(['value', 'checked', 'disabled', 'selected', 'hidden']);

function poser(el: Element, attrs: Attrs) {
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (PROPRIETES.has(k)) (el as unknown as Record<string, unknown>)[k] = v;
    else el.setAttribute(k === 'className' ? 'class' : k, v === true ? '' : String(v));
  }
}

function ajouter(el: Element, enfants: Enfant[]) {
  for (const e of enfants.flat()) {
    if (e === null || e === undefined || e === false) continue;
    el.append(e instanceof Node ? e : document.createTextNode(String(e)));
  }
}

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...enfants: Enfant[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  poser(el, attrs);
  ajouter(el, enfants);
  return el;
}

const SVG = 'http://www.w3.org/2000/svg';
export function s(tag: string, attrs: Attrs = {}, ...enfants: Enfant[]): SVGElement {
  const el = document.createElementNS(SVG, tag);
  poser(el, attrs);
  ajouter(el, enfants);
  return el as SVGElement;
}

/** Petits pictogrammes dessinés (un seul trait, 1,75 px), jamais d'emoji. */
export function picto(nom: 'retour' | 'plus' | 'whatsapp' | 'pdf' | 'signer' | 'reglages' | 'grille' | 'poubelle' | 'crayon'): SVGElement {
  const d: Record<string, string> = {
    retour: 'M15 5l-7 7 7 7',
    plus: 'M12 5v14M5 12h14',
    whatsapp: 'M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20zM9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-1.8-1-1 .8a4 4 0 0 1-2.3-2.3l.8-1-1-1.8L9 9.5z',
    pdf: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
    signer: 'M3 17c3-1 4-6 6-6s1 6 3 6 3-4 5-4 2 2 4 2M3 21h18',
    reglages: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
    grille: 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16M15 4v16',
    poubelle: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
    crayon: 'M4 20l4-1 11-11-3-3L5 16l-1 4z',
  };
  return s('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true', class: 'picto' },
    s('path', { d: d[nom], fill: 'none', stroke: 'currentColor', 'stroke-width': 1.75, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
}

/** Annonce discrète en bas d'écran (jamais d'alerte bloquante pour une action courante). */
export function annoncer(texte: string) {
  const zone = document.getElementById('annonce');
  if (!zone) return;
  zone.textContent = texte;
  zone.classList.add('visible');
  clearTimeout((zone as unknown as { _t?: number })._t);
  (zone as unknown as { _t?: number })._t = window.setTimeout(() => zone.classList.remove('visible'), 3200);
}
