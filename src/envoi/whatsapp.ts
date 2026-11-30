/**
 * Envoi et relance par WhatsApp : c'est l'artisan qui appuie (aucun envoi automatique, aucun serveur).
 * Web Share avec le PDF quand le téléphone le permet ; sinon téléchargement du PDF + lien wa.me avec le texte.
 */
import { formatDh } from '../moteur/argent';
import { totaux } from '../moteur/devis';
import type { Devis } from '../moteur/suivi';
import type { Artisan } from '../donnees/exemple';

/** Numéro marocain au format international sans « + » (212XXXXXXXXX) ; null si incomplet. */
export function telephoneWa(s: string): string | null {
  let n = s.replace(/\D/g, '');
  if (n.startsWith('00')) n = n.slice(2);
  if (n.startsWith('212') && n.length === 12) return n;
  if (n.startsWith('0') && n.length === 10) return '212' + n.slice(1);
  return null;
}

const date = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'Africa/Casablanca' });

function remplir(modele: string, d: Devis, a: Artisan): string {
  const v: Record<string, string> = {
    client: d.client.nom,
    numero: d.numero,
    montant: formatDh(totaux(d.lignes, d.reglages).ttc).replace(/ /g, ' '),
    validite: String(d.reglages.validiteJours),
    artisan: a.raison,
    date: d.envoyeLe ? date(d.envoyeLe) : date(d.cree),
  };
  return modele.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
}

export function messageEnvoi(d: Devis, a: Artisan): string {
  return remplir(a.messageEnvoi, d, a);
}

export function messageRelance(d: Devis, a: Artisan, niveau: 'J3' | 'J7'): string {
  const m = remplir(a.messageRelance, d, a);
  return niveau === 'J7'
    ? m + ` Le devis reste valable jusqu'à la fin de sa période de ${d.reglages.validiteJours} jours ; dites-moi si vous souhaitez le maintenir.`
    : m;
}

export function lienWa(tel: string | null, texte: string): string {
  return `https://wa.me/${tel ?? ''}?text=${encodeURIComponent(texte)}`;
}

type Dependances = {
  navigateur?: Pick<Navigator, 'canShare' | 'share'>;
  telecharger?: (pdf: Uint8Array, nom: string) => void;
  /** false = la fenêtre n'a pas pu s'ouvrir (bloquée) */
  ouvrir?: (url: string) => boolean | void;
};

function telechargerParDefaut(pdf: Uint8Array, nom: string) {
  const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nom });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Ouvre un onglet ; false s'il a été bloqué (« noopener » renverrait toujours null : on coupe l'opener à la main). */
export function ouvrirFenetre(url: string): boolean {
  const w = window.open(url, '_blank');
  if (w) w.opener = null;
  return !!w;
}

export async function partager(
  pdf: Uint8Array, nom: string, texte: string, tel: string | null, dep: Dependances = {},
): Promise<'partage' | 'repli' | 'annule' | 'bloque'> {
  const nav = dep.navigateur ?? (typeof navigator !== 'undefined' ? navigator : undefined);
  const fichier = new File([pdf as BlobPart], nom, { type: 'application/pdf' });
  if (nav?.canShare?.({ files: [fichier] })) {
    try {
      await nav.share({ files: [fichier], text: texte, title: nom });
      return 'partage';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'annule';
      // autre échec du partage : on passe au repli
    }
  }
  (dep.telecharger ?? telechargerParDefaut)(pdf, nom);
  const ouvert = (dep.ouvrir ?? ouvrirFenetre)(lienWa(tel, texte));
  return ouvert === false ? 'bloque' : 'repli';
}
