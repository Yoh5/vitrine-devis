/**
 * Le devis en PDF (pdf-lib, polices standard). La mise en page suit les usages marocains ET reste lisible par
 * le lecteur de Pointage : en-tête de tableau « Désignation », « Total HT », « TVA 20 % », « Total TTC »,
 * « Arrêté le présent devis à la somme de : … », bloc « Client » étiqueté.
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { enLettres, formatDh } from '../moteur/argent';
import { lignesValides, totaux } from '../moteur/devis';
import type { Devis } from '../moteur/suivi';
import type { Artisan } from '../donnees/exemple';

export const MENTION_SIGNATURE =
  "Bon pour accord signé sur l'appareil de l'artisan. Ce n'est pas une signature électronique au sens de la loi 43-20.";
export const PIED = 'Démonstration — artisan et clients fictifs';

const A4: [number, number] = [595.28, 841.89];
const M = 42;
const DROITE = A4[0] - M;
const ENCRE = rgb(0.1, 0.12, 0.18);
const GRIS = rgb(0.42, 0.45, 0.5);
const CARBONE = rgb(0.13, 0.25, 0.55);

const COL = { designation: M, largeurDesignation: 262, qte: 352, unite: 362, pu: 468, montant: DROITE };

const dh = (c: number) => formatDh(c).replace(/ /g, ' ');
const quantite = (q: number) => (q % 100 === 0 ? String(q / 100) : (q / 100).toFixed(2).replace(/0$/, '').replace('.', ','));
const date = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'Africa/Casablanca' });
const heure = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { timeZone: 'Africa/Casablanca', hour: '2-digit', minute: '2-digit' });

export async function devisPdf(dSource: Devis, a: Artisan): Promise<Uint8Array> {
  // une ligne sans libellé ou à montant nul n'est jamais imprimée
  const d: Devis = { ...dSource, lignes: lignesValides(dSource.lignes) };
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Devis ${d.numero}`);
  pdf.setCreator('Souche (démonstration)');
  const f = await pdf.embedFont(StandardFonts.Helvetica);
  const g = await pdf.embedFont(StandardFonts.HelveticaBold);

  // Ce que la police standard (WinAnsi) ne sait pas écrire devient « ? » au lieu de faire planter le PDF.
  const sur = new Map<string, boolean>();
  const propre = (s: string, police: PDFFont = f) =>
    [...s.replace(/[  ]/g, ' ')].map((ch) => {
      if (!sur.has(ch)) { try { police.encodeText(ch); sur.set(ch, true); } catch { sur.set(ch, false); } }
      return sur.get(ch) ? ch : '?';
    }).join('');

  const pages: PDFPage[] = [];
  let p!: PDFPage;
  let y = 0;
  const nouvellePage = () => { p = pdf.addPage(A4); pages.push(p); y = A4[1] - M; };
  const ecrire = (t: string, x: number, yy: number, taille = 9, police = f, couleur = ENCRE) =>
    p.drawText(propre(t, police), { x, y: yy, size: taille, font: police, color: couleur });
  const aDroite = (t: string, xDroite: number, yy: number, taille = 9, police = f) => {
    const s = propre(t, police);
    p.drawText(s, { x: xDroite - police.widthOfTextAtSize(s, taille), y: yy, size: taille, font: police, color: ENCRE });
  };
  const couper = (t: string, largeur: number, taille = 9, police = f): string[] => {
    const lignes: string[] = [];
    let cour = '';
    // un mot plus large que la colonne (référence sans espace) est coupé lettre par lettre
    const mots = propre(t, police).split(/\s+/).filter(Boolean).flatMap((mot) => {
      if (police.widthOfTextAtSize(mot, taille) <= largeur) return [mot];
      const bouts: string[] = [];
      let b = '';
      for (const ch of mot) {
        if (b && police.widthOfTextAtSize(b + ch, taille) > largeur) { bouts.push(b); b = ''; }
        b += ch;
      }
      return b ? [...bouts, b] : bouts;
    });
    for (const mot of mots) {
      const essai = cour ? cour + ' ' + mot : mot;
      if (police.widthOfTextAtSize(essai, taille) <= largeur || !cour) cour = essai;
      else { lignes.push(cour); cour = mot; }
    }
    if (cour) lignes.push(cour);
    return lignes.length ? lignes : [''];
  };

  // ------------------------------------------------ en-tête : l'artisan à gauche, le devis à droite
  // l'artisan à gauche, dans SA colonne (jamais sur « DEVIS », le numéro ou la date) ; le devis à droite
  nouvellePage();
  const LARGEUR_ARTISAN = 300;
  const haut = y;
  aDroite('DEVIS', DROITE, haut - 6, 22, g);
  aDroite(`N° ${d.numero}`, DROITE, haut - 30, 10, g);
  aDroite(`Date : ${date(d.cree)}`, DROITE, haut - 48, 9);
  aDroite(`Validité : ${d.reglages.validiteJours} jours`, DROITE, haut - 60, 9);
  if (d.remplace) aDroite(`Remplace le devis ${d.remplace}`, DROITE, haut - 72, 8);
  y = haut - 4;
  couper(a.raison, LARGEUR_ARTISAN, 15, g).forEach((l, i) => { if (i) y -= 17; ecrire(l, M, y, 15, g); });
  y -= 20;
  for (const t of [a.adresse, `Tél. ${a.telephone}`]) for (const l of couper(t, LARGEUR_ARTISAN)) { ecrire(l, M, y); y -= 12; }
  ecrire(`ICE : ${a.ice}`, M, y);   // seul en tête de ligne : Pointage le relit comme ICE de l'artisan (RC/IF sur la ligne)
  const reste = couper(`IF : ${a.if}   RC : ${a.rc}   Patente : ${a.patente}`, LARGEUR_ARTISAN - 112);
  reste.forEach((l, i) => { ecrire(l, M + 112, y); if (i < reste.length - 1) y -= 12; });
  y = Math.min(y, haut - 72);

  // ------------------------------------------------ client (étiqueté, seul sur sa ligne : Pointage le reconnaît)
  y -= 34;
  const XC = 330;
  ecrire('Client', XC, y, 9, g, CARBONE);
  for (const t of [d.client.nom, d.client.adresse, d.client.telephone ? `Tél. ${d.client.telephone}` : '', d.client.ice ? `ICE : ${d.client.ice}` : '']) {
    if (!t) continue;
    for (const morceau of couper(t, DROITE - XC)) { y -= 12; ecrire(morceau, XC, y); }
  }

  // ------------------------------------------------ tableau
  const entete = () => {
    p.drawRectangle({ x: M, y: y - 5, width: DROITE - M, height: 17, color: rgb(0.93, 0.94, 0.97) });
    ecrire('Désignation', COL.designation + 4, y, 8.5, g);
    aDroite('Qté', COL.qte, y, 8.5, g);
    ecrire('Unité', COL.unite, y, 8.5, g);
    aDroite('P.U. HT', COL.pu, y, 8.5, g);
    aDroite('Montant HT', COL.montant - 4, y, 8.5, g);
    y -= 20;
  };
  const pied = () => {
    const n = pages.length;
    pages.forEach((pg, i) => {
      const t = `${PIED} · Devis ${d.numero} · page ${i + 1} sur ${n}`;
      pg.drawText(propre(t), { x: M, y: 22, size: 7.5, font: f, color: GRIS });
    });
  };
  const BAS = 70;

  y -= 30;
  entete();
  const t = totaux(d.lignes, d.reglages);
  d.lignes.forEach((l, i) => {
    const morceaux = couper(l.libelle, COL.largeurDesignation);
    if (y - 12 * morceaux.length < BAS) { nouvellePage(); entete(); }
    ecrire(morceaux[0], COL.designation + 4, y);
    aDroite(quantite(l.quantite), COL.qte, y);
    ecrire(l.unite, COL.unite, y);
    aDroite(dh(l.prix), COL.pu, y);
    aDroite(dh(t.lignes[i]), COL.montant - 4, y);
    for (const suite of morceaux.slice(1)) { y -= 11; ecrire(suite, COL.designation + 4, y); }
    y -= 6;
    p.drawLine({ start: { x: M, y: y + 2 }, end: { x: DROITE, y: y + 2 }, thickness: 0.4, color: rgb(0.85, 0.86, 0.9) });
    y -= 10;
  });

  // ------------------------------------------------ totaux, lettres, conditions, bon pour accord
  const HAUTEUR_FIN = 250;
  if (y - HAUTEUR_FIN < BAS) nouvellePage();
  y -= 8;
  const XT = 360;
  const total = (libelle: string, c: number, gras = false) => {
    ecrire(libelle, XT, y, gras ? 10 : 9, gras ? g : f);
    aDroite(dh(c), COL.montant - 4, y, gras ? 10 : 9, gras ? g : f);
    y -= gras ? 16 : 13;
  };
  total('Total HT', t.ht);
  if (d.reglages.tva !== null) {
    total(`TVA ${d.reglages.tva} %`, t.tva);
    total('Total TTC', t.ttc, true);
  } else {
    total('Net à payer', t.ttc, true);
  }
  total(`Acompte à la commande (${d.reglages.acompte} %)`, t.acompte);

  y -= 8;
  for (const l of couper(`Arrêté le présent devis à la somme de : ${enLettres(t.ttc)}.`, DROITE - M)) { ecrire(l, M, y); y -= 12; }
  if (d.reglages.tva === null) { ecrire('TVA non applicable : artisan non assujetti à la TVA.', M, y); y -= 12; }
  y -= 6;
  ecrire('Conditions', M, y, 9, g, CARBONE);
  y -= 12;
  for (const l of [
    `Acompte de ${d.reglages.acompte} % à la commande, solde à la fin des travaux.`,
    `Devis valable ${d.reglages.validiteJours} jours à compter de son établissement.`,
  ]) { ecrire(l, M, y); y -= 12; }

  y -= 10;
  ecrire('Bon pour accord', M, y, 9, g, CARBONE);
  y -= 8;
  const cadre = { x: M, y: y - 70, width: 230, height: 70 };
  p.drawRectangle({ ...cadre, borderColor: rgb(0.7, 0.72, 0.8), borderWidth: 0.6 });
  if (d.signature) {
    const img = await pdf.embedPng(d.signature.png);
    const echelle = Math.min((cadre.width - 10) / img.width, (cadre.height - 10) / img.height, 1);
    const w = img.width * echelle, h = img.height * echelle;
    p.drawImage(img, { x: cadre.x + (cadre.width - w) / 2, y: cadre.y + (cadre.height - h) / 2, width: w, height: h });
    let yy = y - 4;
    const XS = M + 245;
    for (const l of couper(`Signé par ${d.signature.nom}, le ${date(d.signature.le)} à ${heure(d.signature.le)}.`, DROITE - XS)) { ecrire(l, XS, yy); yy -= 12; }
    for (const l of couper(MENTION_SIGNATURE, DROITE - XS, 7.5)) { ecrire(l, XS, yy, 7.5, f, GRIS); yy -= 10; }
  } else {
    ecrire('Date, nom et signature du client', M + 245, y - 4, 8, f, GRIS);
  }

  pied();
  return pdf.save();
}
