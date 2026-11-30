/** Tests écrits d'après la relecture indépendante du 30/11 : chacun reproduit un défaut AVANT sa correction. */
import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { lirePdf } from '../../factures/src/moteur/pdf';
import { lire } from '../../factures/src/moteur/lire';
import { quantiteRetenue } from '../src/moteur/devis';
import { aRelancer, modifiable, type Devis } from '../src/moteur/suivi';
import { devisPdf } from '../src/pdf/devis-pdf';
import { ARTISAN, devisExemple } from '../src/donnees/exemple';
import { partager } from '../src/envoi/whatsapp';
import { demanderPersistance } from '../src/donnees/base';

const [d0] = devisExemple(['DV-2026-0001', 'DV-2026-0002', 'DV-2026-0003', 'DV-2026-0004', 'DV-2026-0005'], new Date('2026-12-01T12:00:00Z'));

describe('Important 1 : une ligne à montant nul n\'entre jamais dans le devis', () => {
  it('quantiteRetenue refuse une quantité ou un montant nul', () => {
    expect(quantiteRetenue(0, 12000)).toBe(false);             // 0,05 × 0,05 m → surface 0
    expect(quantiteRetenue(1, 40)).toBe(false);                // 0,01 × 0,40 DH → 0,00 DH
    expect(quantiteRetenue(2450, 12000)).toBe(true);
  });
  it('le PDF n\'imprime pas une ligne nulle', async () => {
    const d: Devis = { ...d0, lignes: [...d0.lignes, { libelle: 'Ligne nulle', unite: 'u', quantite: 0, prix: 1000 }] };
    const L = lire(await lirePdf(pdfjs as never, (await devisPdf(d, ARTISAN)).slice()));
    expect(L.lignes.some((l) => l.designation.startsWith('Ligne nulle'))).toBe(false);
    expect(L.statut).toBe('verifiee');
  });
});

describe('Important 2 : un devis envoyé ou accepté ne se modifie pas sous le même numéro', () => {
  it('modifiable', () => {
    expect(modifiable({ ...d0, etat: 'brouillon', envoyeLe: null })).toBe(true);
    expect(modifiable({ ...d0, etat: 'envoye' })).toBe(false);
    expect(modifiable({ ...d0, etat: 'accepte', signature: null })).toBe(false);
    expect(modifiable({ ...d0, etat: 'refuse' })).toBe(false);
  });
});

describe('Important 3 : demander au navigateur de ne pas effacer les données', () => {
  it('appelle storage.persist() quand il existe, sans planter sinon', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    expect(await demanderPersistance({ storage: { persist, persisted: vi.fn().mockResolvedValue(false) } } as never)).toBe(true);
    expect(persist).toHaveBeenCalledOnce();
    expect(await demanderPersistance({} as never)).toBe(false);
  });
});

describe('Important 4 : un envoi bloqué n\'est pas compté comme envoyé', () => {
  it('fenêtre WhatsApp bloquée → « bloque »', async () => {
    const r = await partager(new Uint8Array([1]), 'a.pdf', 't', null, { navigateur: {} as never, telecharger: vi.fn(), ouvrir: () => false });
    expect(r).toBe('bloque');
  });
});

describe('relances après une relance tardive', () => {
  const envoye = (p: Partial<Devis>): Devis => ({ ...d0, etat: 'envoye', envoyeLe: '2026-12-01T09:00:00Z', ...p });
  it('première relance faite à J8 : pas de nouvelle alerte le lendemain', () => {
    expect(aRelancer(envoye({ relances: ['2026-12-09T10:00:00Z'] }), new Date('2026-12-10T10:00:00Z'))).toBeNull();
  });
  it('relance faite à J6 : la suivante attend 4 jours', () => {
    const d = envoye({ relances: ['2026-12-07T10:00:00Z'] });
    expect(aRelancer(d, new Date('2026-12-09T10:00:00Z'))).toBeNull();
    expect(aRelancer(d, new Date('2026-12-11T10:00:00Z'))).toBe('J7');
  });
});

describe('mise en page : rien ne déborde sur la colonne voisine', () => {
  it('nom d\'entreprise long et mot très long', async () => {
    const a = { ...ARTISAN, raison: 'Entreprise Générale de Rénovation et de Travaux Divers Ben Abdellah SARL (démonstration)' };
    const d: Devis = { ...d0, lignes: [{ libelle: 'Référence ' + 'X'.repeat(70), unite: 'u', quantite: 100, prix: 10000 }] };
    const pages = await lirePdf(pdfjs as never, (await devisPdf(d, a)).slice());
    const morceaux = pages[0].lignes.flatMap((l) => l.morceaux);
    const devisMot = morceaux.find((m) => m.texte === 'DEVIS')!;
    for (const m of morceaux) if (m.y > devisMot.y - 20 && m.x0 < devisMot.x0) expect(m.x1).toBeLessThan(devisMot.x0 - 4);
    const qte = morceaux.find((m) => m.texte === 'Qté')!;
    for (const m of morceaux.filter((x) => x.texte.includes('XXXX'))) expect(m.x1).toBeLessThan(qte.x0);
  });
});
