/**
 * Chaque devis produit est RELU par le moteur de Pointage (écrit séparément, pour lire des factures reçues).
 * Deux moteurs indépendants qui s'accordent : le calcul est vérifié, pas seulement affirmé.
 */
import { describe, expect, it } from 'vitest';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { lirePdf } from '../../factures/src/moteur/pdf';
import { lire } from '../../factures/src/moteur/lire';
import { devisPdf } from '../src/pdf/devis-pdf';
import { totaux, type LigneDevis, type Unite } from '../src/moteur/devis';
import { ARTISAN, CLIENTS, devisExemple } from '../src/donnees/exemple';
import { signer, type Devis } from '../src/moteur/suivi';
import { libelleCote, surface } from '../src/moteur/surface';

// un vrai PNG 1×1 (noir) pour la signature
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));

async function relire(d: Devis, artisan = ARTISAN) {
  const octets = await devisPdf(d, artisan);
  const pages = await lirePdf(pdfjs as never, octets.slice());
  return { lecture: lire(pages), pages, texte: pages.flatMap((p) => p.lignes.map((l) => l.texte)).join(' ') };
}
const plat = (s: string) => s.replace(/\s+/g, ' ').trim();

let graine = 20261201;
const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
const entre = (a: number, b: number) => a + Math.floor(hasard() * (b - a + 1));
const MOTS = ['pose', 'fourniture', 'reprise', 'enduit', 'carrelage', 'faïence', 'salle', 'cuisine', 'murs', 'plafond',
  'raccordement', 'évacuation', 'peinture', 'acrylique', 'satinée', 'gaine', 'câble', 'tableau', 'porte', 'fenêtre'];
const UNITES: Unite[] = ['m²', 'ml', 'u', 'forfait', 'h'];

function devisAuHasard(i: number): Devis {
  const lignes: LigneDevis[] = Array.from({ length: entre(1, 40) }, () => {
    let lib = 'Travaux';
    const cible = entre(10, 160);
    while (lib.length < cible) lib += ' ' + MOTS[entre(0, MOTS.length - 1)];
    return { libelle: lib.slice(0, 160).trim(), unite: UNITES[entre(0, 4)], quantite: entre(1, 50000), prix: entre(100, 500000) };
  });
  return {
    numero: `DV-2026-${String(100 + i).padStart(4, '0')}`, cree: '2026-12-01T09:00:00Z', client: CLIENTS[i % 4], lignes,
    reglages: { tva: i % 5 === 0 ? null : 20, acompte: 30, validiteJours: 30 },
    etat: 'brouillon', envoyeLe: null, relances: [], signature: null, remplace: null,
  };
}

const exemples = devisExemple(['DV-2026-0001', 'DV-2026-0002', 'DV-2026-0003', 'DV-2026-0004', 'DV-2026-0005'], new Date('2026-12-01T12:00:00Z'));
const auHasard = Array.from({ length: 20 }, (_, i) => devisAuHasard(i));

describe('relecture par Pointage', () => {
  it.each([...exemples, ...auHasard].map((d) => [d.numero, d]))('%s : tout tombe juste', async (_n, d) => {
    const { lecture: L, texte } = await relire(d as Devis);
    const dv = d as Devis;
    const t = totaux(dv.lignes, dv.reglages);
    expect(L.type).toBe('devis');
    expect(L.numero).toBe(dv.numero);
    expect(L.ht).toBe(t.ht);
    expect(L.ttc).toBe(t.ttc);
    expect(L.lettres?.accord).toBe(true);
    expect(L.iceFournisseur).toBe(ARTISAN.ice);
    if (dv.reglages.tva === null) {
      expect(L.ttc).toBe(L.ht);
      expect(L.alertes.every((a) => a.code === 'tva_introuvable')).toBe(true);
      expect(texte).toMatch(/non assujetti/i);
    } else {
      expect(L.tva).toEqual([{ taux: 20, montant: t.tva }]);
      expect(L.alertes).toEqual([]);
      expect(L.statut).toBe('verifiee');
    }
    expect(L.lignes.length).toBe(dv.lignes.length);
  });
});

describe('libellés cotés (calepinage)', () => {
  it('des libellés avec leurs cotes, même coupés sur deux lignes, ne créent pas de ligne fantôme', async () => {
    const lignes: LigneDevis[] = [
      { libelle: libelleCote('Fourniture et pose de carrelage grès cérame rectifié 60×60 avec plinthes assorties', 600, 540), unite: 'm²', quantite: surface(600, 540), prix: 28000, cotes: [600, 540] },
      { libelle: libelleCote('Pose de faïence murale', 370, 500), unite: 'm²', quantite: surface(370, 500), prix: 14000, cotes: [370, 500] },
    ];
    const d: Devis = { ...exemples[3], lignes };
    const { lecture: L } = await relire(d);
    expect(L.lignes.length).toBe(2);
    expect(L.alertes).toEqual([]);
    expect(L.ttc).toBe(totaux(lignes, d.reglages).ttc);
  });
});

describe('mise en page', () => {
  it('plus de 20 lignes : plusieurs pages, aucun libellé coupé', async () => {
    const d = auHasard.find((x) => x.lignes.length > 25)!;
    const { pages, texte } = await relire(d);
    expect(pages.length).toBeGreaterThanOrEqual(2);
    // la 1re ligne d'un libellé coupé partage sa ligne avec Qté / Unité / P.U. / Montant : on retire ces colonnes
    const sansColonnes = texte.split(/\s+/).filter((m) => !/^\d[\d,]*$/.test(m) && !['m²', 'ml', 'u', 'forfait', 'h'].includes(m)).join(' ');
    for (const l of d.lignes) expect(sansColonnes).toContain(plat(l.libelle));
  });
  it('le pied de page dit que c\'est une démonstration', async () => {
    expect((await relire(exemples[0])).texte).toMatch(/Démonstration — artisan et clients fictifs/);
  });
  it('devis signé : nom, mention loi 43-20, et toujours juste pour Pointage', async () => {
    const s = signer(exemples[0], { nom: 'Fatima Alaoui', le: '2026-12-02T11:00:00Z', png: PNG });
    const { lecture, texte } = await relire(s);
    expect(texte).toContain('Fatima Alaoui');
    expect(plat(texte)).toContain("Ce n'est pas une signature électronique au sens de la loi 43-20.");
    expect(lecture.statut).toBe('verifiee');
  });
  it('un caractère que la police ne sait pas écrire ne fait pas planter le PDF', async () => {
    const d = { ...exemples[0], client: { ...exemples[0].client, nom: 'Mme فاطمة Alaoui' } };
    await expect(devisPdf(d, ARTISAN)).resolves.toBeInstanceOf(Uint8Array);
  });
});
