/** L'état de l'application : une base dans le téléphone, relue après chaque changement, et la navigation par #. */
import { ouvrir, type Artisan, type Base } from '../donnees/base';
import type { Poste } from '../moteur/devis';
import { joursEntre, type Devis } from '../moteur/suivi';
import { formatDh } from '../moteur/argent';

export type Etat = { base: Base; artisan: Artisan; postes: Poste[]; devis: Devis[] };
export let etat!: Etat;

let rendu: () => void = () => {};
export const surRendu = (f: () => void) => { rendu = f; };

export async function charger() {
  const base = etat?.base ?? (await ouvrir());
  const [artisan, postes, devis] = await Promise.all([base.artisan(), base.postes(), base.devis()]);
  devis.sort((a, b) => b.cree.localeCompare(a.cree));
  etat = { base, artisan, postes, devis };
}

/** Enregistre puis redessine. */
export async function rafraichir() {
  await charger();
  rendu();
}

export function aller(route: string) {
  if (location.hash === route) rendu();
  else location.hash = route;
}

export const dh = (c: number) => formatDh(c).replace(/ /g, ' ') + ' DH';
export const qte = (q: number) => (q % 100 === 0 ? String(q / 100) : (q / 100).toFixed(2).replace('.', ','));
export const dateCourte = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Africa/Casablanca' });
export const date = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Africa/Casablanca' });
/** Même compte de jours que les relances (jours calendaires), pour ne jamais afficher deux nombres différents. */
export function ilYa(iso: string, maintenant = new Date()): string {
  const j = joursEntre(iso, maintenant);
  return j <= 0 ? "aujourd'hui" : j === 1 ? 'hier' : `il y a ${j} jours`;
}
