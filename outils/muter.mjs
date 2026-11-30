// Mutations : chaque défaut est injecté seul ; `npx vitest run` DOIT échouer. Le fichier est toujours restauré.
//   node outils/muter.mjs
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const M = [
  ['TVA calculée ligne par ligne', 'src/moteur/devis.ts', 'const tva = r.tva === null ? 0 : Math.round((ht * r.tva) / 100);', 'const tva = r.tva === null ? 0 : ls.reduce((a, b) => a + Math.round((b * (r.tva as number)) / 100), 0);'],
  ['montant de ligne tronqué au lieu d\'arrondi', 'src/moteur/devis.ts', 'const montant = (l: LigneDevis) => Math.round((l.quantite * l.prix) / 100);', 'const montant = (l: LigneDevis) => Math.floor((l.quantite * l.prix) / 100);'],
  ['acompte calculé sur le HT', 'src/moteur/devis.ts', 'acompte: Math.round((ttc * r.acompte) / 100)', 'acompte: Math.round((ht * r.acompte) / 100)'],
  ['ligne vide comptée', 'src/moteur/devis.ts', "l.libelle.trim() !== '' && montant(l) > 0", 'montant(l) > 0'],
  ['« quatre-vingt » sans s en fin de nombre', 'src/moteur/argent.ts', "(fin ? 'quatre-vingts' : 'quatre-vingt')", "'quatre-vingt'"],
  ['« vingt-un » au lieu de « vingt et un »', 'src/moteur/argent.ts', "(u === 1 ? ' et un' : '-' + UNITES[u])", "('-' + UNITES[u])"],
  ['le compteur de numéros n\'avance pas (numéro réutilisé)', 'src/donnees/base.ts', 's.put(compteur, annee);', 's.put(dernier, annee);'],
  ['numéro sur 3 chiffres', 'src/moteur/suivi.ts', "padStart(4, '0')", "padStart(3, '0')"],
  ['relance à J+2 au lieu de J+3', 'src/moteur/suivi.ts', 'export const RELANCE_J3 = 3;', 'export const RELANCE_J3 = 2;'],
  ['un devis signé peut être re-signé', 'src/moteur/suivi.ts', 'if (d.signature) throw', 'if (false && d.signature) throw'],
  ['téléphone sans indicatif 212', 'src/envoi/whatsapp.ts', "return '212' + n.slice(1);", 'return n;'],
  ['surface tronquée', 'src/moteur/surface.ts', 'return Math.round((longueur * largeur) / 100);', 'return Math.floor((longueur * largeur) / 100);'],
  ['cotes du libellé en mètres décimaux', 'src/moteur/surface.ts', 'return `${libelle} — ${longueur} × ${largeur} cm`;', "return `${libelle} — ${(longueur / 100).toFixed(2).replace('.', ',')} × ${(largeur / 100).toFixed(2).replace('.', ',')} m`;"],
  ['PDF : ligne de TVA mal étiquetée', 'src/pdf/devis-pdf.ts', 'total(`TVA ${d.reglages.tva} %`, t.tva);', 'total(`Taxe ${d.reglages.tva} %`, t.tva);'],
  ['PDF : montant en lettres du HT au lieu du TTC', 'src/pdf/devis-pdf.ts', 'somme de : ${enLettres(t.ttc)}.', 'somme de : ${enLettres(t.ht)}.'],
  ['un devis envoyé reste modifiable', 'src/moteur/suivi.ts', "return d.etat === 'brouillon' && d.signature === null;", 'return d.signature === null;'],
  ['une ligne à montant nul est acceptée', 'src/moteur/devis.ts', 'return quantite > 0 && Math.round((quantite * prix) / 100) > 0;', 'return quantite >= 0;'],
  ['seconde relance sans attendre 4 jours', 'src/moteur/suivi.ts', 'depuis >= RELANCE_J7 - RELANCE_J3', 'depuis >= 0'],
  ['le PDF imprime les lignes nulles', 'src/pdf/devis-pdf.ts', 'lignes: lignesValides(dSource.lignes)', 'lignes: dSource.lignes'],
  ['un tapotement vaut signature', 'src/ui/signature.ts', 'export const LONGUEUR_MIN = 40;', 'export const LONGUEUR_MIN = 0;'],
];

let tuees = 0;
const lignes = [];
for (const [nom, fichier, avant, apres] of M) {
  const original = readFileSync(fichier, 'utf8');
  if (original.split(avant).length !== 2) throw new Error(`motif introuvable ou multiple : ${nom}`);
  writeFileSync(fichier, original.replace(avant, apres));
  let tuee = false;
  try { execSync('npx vitest run', { stdio: 'ignore' }); } catch { tuee = true; } finally { writeFileSync(fichier, original); }
  tuees += tuee ? 1 : 0;
  lignes.push(`| ${nom} | \`${fichier}\` | ${tuee ? 'tuée' : '**SURVIVANTE**'} |`);
  console.log(`${tuee ? 'tuée      ' : 'SURVIVANTE'}  ${nom}`);
}
console.log(`\n${tuees}/${M.length} mutations tuées`);
writeFileSync('outils/mutations.md', `| mutation | fichier | résultat |\n|---|---|---|\n${lignes.join('\n')}\n\n**${tuees}/${M.length} tuées.**\n`);
process.exit(tuees === M.length ? 0 : 1);
