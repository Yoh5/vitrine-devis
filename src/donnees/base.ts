/**
 * Tout est rangé dans le téléphone (IndexedDB) ; rien n'est envoyé nulle part.
 * Le compteur des numéros vit dans son propre magasin, que la remise à zéro ne touche JAMAIS :
 * un numéro de devis n'est jamais réutilisé.
 */
import type { Poste } from '../moteur/devis';
import { prochainNumero, type Devis } from '../moteur/suivi';
import { ARTISAN, POSTES, devisExemple, type Artisan } from './exemple';

export type { Artisan } from './exemple';

export type Base = {
  artisan(): Promise<Artisan>;
  enregistrerArtisan(a: Artisan): Promise<void>;
  postes(): Promise<Poste[]>;
  enregistrerPoste(p: Poste): Promise<void>;
  supprimerPoste(id: string): Promise<void>;
  devis(): Promise<Devis[]>;
  enregistrerDevis(d: Devis): Promise<void>;
  nouveauNumero(annee: number): Promise<string>;
  remettreDemo(): Promise<void>;
};

const NOM = 'souche';
const VERSION = 1;
type Magasin = 'reglages' | 'postes' | 'devis' | 'compteurs';

const req = <T>(r: IDBRequest<T>) =>
  new Promise<T>((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const fin = (t: IDBTransaction) =>
  new Promise<void>((ok, ko) => { t.oncomplete = () => ok(); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error); });

function ouvrirBrut(): Promise<IDBDatabase> {
  const r = indexedDB.open(NOM, VERSION);
  r.onupgradeneeded = () => {
    const db = r.result;
    db.createObjectStore('reglages');
    db.createObjectStore('postes', { keyPath: 'id' });
    db.createObjectStore('devis', { keyPath: 'numero' });
    db.createObjectStore('compteurs');
  };
  return req(r);
}

/**
 * Demande au navigateur de ne pas effacer les données (Safari les efface sinon après ~7 jours sans visite, Android
 * sous pression de stockage : devis perdus et numéros qui recommencent à 0001).
 */
export async function demanderPersistance(nav: Pick<Navigator, 'storage'> = navigator): Promise<boolean> {
  if (!nav.storage?.persist) return false;
  if (await nav.storage.persisted?.()) return true;
  return nav.storage.persist();
}

export async function ouvrir(): Promise<Base> {
  const db = await ouvrirBrut();

  const tout = async <T>(m: Magasin): Promise<T[]> => req(db.transaction(m).objectStore(m).getAll()) as Promise<T[]>;
  const mettre = async (m: Magasin, v: unknown, cle?: IDBValidKey) => {
    const t = db.transaction(m, 'readwrite');
    t.objectStore(m).put(v, cle);
    await fin(t);
  };

  /** Prend le numéro suivant de façon atomique (une seule transaction). */
  async function nouveauNumero(annee: number): Promise<string> {
    const t = db.transaction('compteurs', 'readwrite');
    const s = t.objectStore('compteurs');
    const dernier = ((await req(s.get(annee))) as number | undefined) ?? 0;
    const { numero, compteur } = prochainNumero(annee, dernier);
    s.put(compteur, annee);
    await fin(t);
    return numero;
  }

  async function semer() {
    const annee = new Date().getFullYear();
    const numeros: string[] = [];
    for (let i = 0; i < 5; i++) numeros.push(await nouveauNumero(annee));
    const t = db.transaction(['reglages', 'postes', 'devis'], 'readwrite');
    t.objectStore('reglages').put(structuredClone(ARTISAN), 'artisan');
    for (const p of POSTES) t.objectStore('postes').put(p);
    for (const d of devisExemple(numeros)) t.objectStore('devis').put(d);
    await fin(t);
  }

  const dejaSeme = (await req(db.transaction('reglages').objectStore('reglages').get('artisan'))) !== undefined;
  if (!dejaSeme) await semer();

  return {
    artisan: async () => (await req(db.transaction('reglages').objectStore('reglages').get('artisan'))) as Artisan,
    enregistrerArtisan: (a) => mettre('reglages', a, 'artisan'),
    postes: () => tout<Poste>('postes'),
    enregistrerPoste: (p) => mettre('postes', p),
    supprimerPoste: async (id) => {
      const t = db.transaction('postes', 'readwrite');
      t.objectStore('postes').delete(id);
      await fin(t);
    },
    devis: () => tout<Devis>('devis'),
    enregistrerDevis: (d) => mettre('devis', d),
    nouveauNumero,
    remettreDemo: async () => {
      const t = db.transaction(['reglages', 'postes', 'devis'], 'readwrite');
      for (const m of ['reglages', 'postes', 'devis'] as const) t.objectStore(m).clear();
      await fin(t);
      await semer();
    },
  };
}
