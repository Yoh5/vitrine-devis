/**
 * Montants : toujours des CENTIMES entiers ; quantités : des CENTIÈMES entiers (24,5 m² = 2450).
 * Le montant en lettres suit l'orthographe traditionnelle (« quatre-vingts », « deux cents », « soixante et onze »).
 */

const UNITES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
  'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const DIZAINES: Record<number, string> = { 2: 'vingt', 3: 'trente', 4: 'quarante', 5: 'cinquante', 6: 'soixante' };

/** 0 < n < 100 ; `fin` : rien ne suit dans le nombre (seul cas où « quatre-vingts » prend un s). */
function moinsDeCent(n: number, fin: boolean): string {
  if (n <= 16) return UNITES[n];
  if (n < 20) return 'dix-' + UNITES[n - 10];
  const d = Math.floor(n / 10);
  const u = n % 10;
  if (d === 7 || d === 9) {
    const base = d === 7 ? 'soixante' : 'quatre-vingt';
    const reste = 10 + u;
    const sep = d === 7 && u === 1 ? ' et ' : '-';
    return base + sep + moinsDeCent(reste, true);
  }
  if (d === 8) return u === 0 ? (fin ? 'quatre-vingts' : 'quatre-vingt') : 'quatre-vingt-' + UNITES[u];
  if (u === 0) return DIZAINES[d];
  return DIZAINES[d] + (u === 1 ? ' et un' : '-' + UNITES[u]);
}

/** 0 < n < 1000. */
function moinsDeMille(n: number, fin: boolean): string {
  const c = Math.floor(n / 100);
  const r = n % 100;
  const mots: string[] = [];
  if (c === 1) mots.push('cent');
  else if (c > 1) mots.push(UNITES[c] + (r === 0 && fin ? ' cents' : ' cent'));
  if (r > 0) mots.push(moinsDeCent(r, fin));
  return mots.join(' ');
}

/** Entier ≥ 0 en lettres ; `deDevant` : vrai si le nombre finit par « million(s) » tout rond. */
function entier(n: number): { texte: string; millionsRonds: boolean } {
  if (n === 0) return { texte: 'zéro', millionsRonds: false };
  const millions = Math.floor(n / 1_000_000);
  const milliers = Math.floor((n % 1_000_000) / 1000);
  const reste = n % 1000;
  const mots: string[] = [];
  if (millions > 0) mots.push((millions === 1 ? 'un' : moinsDeMille(millions, false)) + (millions > 1 ? ' millions' : ' million'));
  if (milliers > 0) mots.push((milliers === 1 ? '' : moinsDeMille(milliers, false) + ' ') + 'mille');
  if (reste > 0) mots.push(moinsDeMille(reste, true));
  return { texte: mots.join(' '), millionsRonds: millions > 0 && milliers === 0 && reste === 0 };
}

export function enLettres(c: number): string {
  if (!Number.isInteger(c) || c < 0) throw new Error(`montant invalide : ${c}`);
  const dh = Math.floor(c / 100);
  const cts = c % 100;
  const e = entier(dh);
  let t = e.texte + (e.millionsRonds ? ' de' : '') + (dh <= 1 ? ' dirham' : ' dirhams');
  if (cts > 0) t += ' et ' + entier(cts).texte + (cts === 1 ? ' centime' : ' centimes');
  return t;
}

/** « 1 234,50 » (espace fine insécable entre les milliers). */
export function formatDh(c: number): string {
  const dh = Math.floor(c / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${dh},${String(c % 100).padStart(2, '0')}`;
}

/** Centièmes : « 24,5 » | « 24.5 » | « 24 » → 2450 ; plus de 2 décimales, négatif ou texte → null. */
export function lireQuantite(s: string): number | null {
  const m = s.trim().match(/^(\d+)(?:[.,](\d{1,2}))?$/);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

/** Centimes : « 1 234,50 » | « 18.5 » | « 120 » → 123450 | 1850 | 12000 ; sinon null. */
export function lirePrix(s: string): number | null {
  return lireQuantite(s.replace(/[\s  ]/g, ''));
}
