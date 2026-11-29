# Souche — plan de construction (démo n°7, devis d'artisan sur téléphone)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** une application web installable, hors ligne, où un artisan fait un devis juste en moins de 2 minutes, le fait signer au doigt, l'envoie et le relance par WhatsApp.

**Architecture:** Vite + TypeScript sans framework, tout dans le navigateur. Un moteur pur (`src/moteur/`) calcule montants, lettres, numéros et relances ; `src/donnees/` range tout dans IndexedDB ; `src/pdf/` produit le PDF ; l'interface (`src/ui/`) ne fait qu'afficher et appeler le moteur. Chaque PDF produit par les tests est relu par le moteur de Pointage.

**Tech Stack:** Vite, TypeScript, vitest, pdf-lib (MIT), fake-indexeddb (Apache 2.0, tests seulement), pdfjs-dist (Apache 2.0, tests seulement, pour la relecture Pointage), Playwright (tests hors ligne), Netlify.

**Spec:** `AI/vitrines/devis/docs/2026-11-30-devis-artisan-design.md` (approuvée le 30/11/2026).

## Global Constraints

- Dossier `AI/vitrines/devis/` ; git local ; dépôt distant `Yoh5/vitrine-devis` créé PAR AXEL, public et mise en ligne seulement avec son accord.
- Montants en **centimes entiers** partout ; quantités en **centièmes entiers** (24,5 m² = 2450). Jamais de flottant dans un montant.
- Arrondi : au centime le plus proche, demi vers le haut (`Math.round` sur des entiers positifs).
- TVA : 20 % par défaut, calculée sur le **total HT** ; option « non assujetti » (aucune TVA, mention imprimée).
- Validité 30 jours ; acompte 30 % du TTC ; tous deux réglables.
- Numéros : `DV-AAAA-NNNN`, continus par année, jamais réutilisés (même après suppression ou remise à zéro de la démo).
- Relance : « à relancer » à J+3 puis J+7 après l'envoi, si ni accepté ni refusé ; « expiré » après la validité.
- Signature au doigt : le devis passe à « accepté » ; nom, date-heure et image imprimés ; mention exacte sur l'écran et le PDF : « Bon pour accord signé sur l'appareil de l'artisan. Ce n'est pas une signature électronique au sens de la loi 43-20. » Un devis signé n'est plus modifiable : « modifier » crée une nouvelle version (nouveau numéro, champ `remplace`).
- Rien ne quitte le téléphone sauf ce que l'artisan envoie lui-même par WhatsApp. Aucune requête réseau hors du site.
- Pied du PDF et de l'appli : « Démonstration — artisan et clients fictifs ».
- Interface en français ; mobile 375 px d'abord, bureau ensuite. UI passée par impeccable / ui-ux-pro-max, palette tirée du sujet (carnet à souches : carbone bleu, mètre jaune), contrastes mesurés.
- Commit seulement si `npm test` sort avec le code 0 (pas de `| tail` avant `&&`).

## Review Focus

1. **Quantité tapée avec une virgule ou un point** (« 24,5 », « 24.5 », « 24 ») → 2450 centièmes dans les trois cas ; « 24,555 » ou « abc » refusé avec un message, jamais arrondi en silence. → Tâche 2.
2. **Libellé très long ou beaucoup de lignes** → le PDF passe à la ligne et sur une 2ᵉ page sans rien couper ; Pointage relit toujours juste. → Tâche 5.
3. **Numérotation après suppression ou remise à zéro de la démo** → jamais de numéro réutilisé. → Tâche 3 et 4.
4. **Téléphone client mal formé** (« 06 12 34 56 78 », « +212612345678 », « 0612-34-56-78 », vide) → lien WhatsApp `212612345678` dans les trois premiers cas ; vide → partage sans destinataire. → Tâche 7.
5. **Montant zéro ou ligne vide** → une ligne à 0 ou sans libellé n'entre pas dans le devis ; un devis sans ligne ne s'envoie pas. → Tâche 2.

---

### Task 1: Montants et lettres (+ mise en place du projet)

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore` (copiés et adaptés de `vitrines/factures/`)
- Create: `src/moteur/argent.ts`
- Test: `test/argent.test.ts`

**Interfaces:**
- Produces: `formatDh(c: number): string` ; `enLettres(c: number): string` ; `lireQuantite(s: string): number | null` (centièmes) ; `lirePrix(s: string): number | null` (centimes).

- [ ] **Step 1:** `git init`, scaffold Vite TS sans framework, `npm i -D vitest pdfjs-dist fake-indexeddb @playwright/test` et `npm i pdf-lib` (licences vérifiées : MIT / Apache 2.0). `npm test` tourne (0 test).
- [ ] **Step 2: tests qui échouent**

```ts
expect(formatDh(123450)).toBe('1 234,50');            // espace insécable fine U+202F entre milliers
expect(enLettres(690000)).toBe('six mille neuf cents dirhams');
expect(enLettres(297120)).toBe('deux mille neuf cent soixante et onze dirhams et vingt centimes');
expect(enLettres(8000)).toBe('quatre-vingts dirhams');
expect(enLettres(8100)).toBe('quatre-vingt-un dirhams');
expect(enLettres(100)).toBe('un dirham');
expect(enLettres(100000000)).toBe('un million de dirhams');
expect(lireQuantite('24,5')).toBe(2450); expect(lireQuantite('24.5')).toBe(2450); expect(lireQuantite('24')).toBe(2400);
expect(lireQuantite('24,555')).toBeNull(); expect(lireQuantite('abc')).toBeNull(); expect(lireQuantite('-3')).toBeNull();
```
Plus un test **aller-retour** : pour 2 000 montants tirés (graine fixe) entre 1 et 99 999 999 centimes, plus 0,80 DH, 1 DH, 71, 80, 81, 91, 100, 200, 1 000, 1 001, 1 000 000 DH : `sommeEnLettres('somme de : ' + enLettres(c)).centimes === c`, avec `sommeEnLettres` importé de `../../factures/src/moteur/lettres`.

- [ ] **Step 3:** lancer `npx vitest run test/argent.test.ts` → FAIL (module absent).
- [ ] **Step 4:** écrire `argent.ts` (orthographe traditionnelle : traits d'union sous cent, « et » pour 21/31/41/51/61/71, « cents » et « vingts » au pluriel seulement en fin de nombre, « mille » invariable, « million(s) de dirhams »).
- [ ] **Step 5:** `npm test` → PASS ; commit « Montants et lettres, relus par le moteur de Pointage ».

### Task 2: Calcul du devis

**Files:** Create `src/moteur/devis.ts` · Test `test/devis.test.ts`

**Interfaces:**
- Consumes: `lireQuantite`, `lirePrix` (Tâche 1).
- Produces:
```ts
type Unite = 'm²' | 'ml' | 'u' | 'forfait' | 'h';
type Poste = { id: string; metier: string; libelle: string; unite: Unite; prix: number; fournitures: boolean };
type LigneDevis = { libelle: string; unite: Unite; quantite: number; prix: number };   // centièmes, centimes
type Reglages = { tva: 20 | null; acompte: number; validiteJours: number };            // tva null = non assujetti
type Totaux = { lignes: number[]; ht: number; tva: number; ttc: number; acompte: number };
function totaux(lignes: LigneDevis[], r: Reglages): Totaux
function lignesValides(lignes: LigneDevis[]): LigneDevis[]
```
- [ ] **Step 1: tests** : 24,50 m² × 120,00 DH = 2 940,00 ; 3 lignes 2 940 + 2 070 + 740 → HT 5 750,00, TVA 1 150,00, TTC 6 900,00, acompte 30 % 2 070,00 ; non assujetti → tva 0, ttc = ht ; 0,33 u × 10,00 → 3,30 ; arrondi : 0,33 × 3,05 = 1,0065 → 1,01 (33 centièmes × 305 centimes) ; `lignesValides` retire libellé vide et montant 0 ; `totaux([])` → tout à 0.
- [ ] **Step 2:** FAIL → **Step 3:** implémenter (`montant = Math.round(quantite * prix / 100)`) → **Step 4:** PASS → **Step 5:** commit.

### Task 3: Numéros, états, relances

**Files:** Create `src/moteur/suivi.ts` · Test `test/suivi.test.ts`

**Interfaces:**
- Consumes: `LigneDevis`, `Reglages` (Tâche 2).
- Produces:
```ts
type Etat = 'brouillon' | 'envoye' | 'accepte' | 'refuse' | 'expire';
type Signature = { nom: string; le: string; png: Uint8Array };
type Devis = { numero: string; cree: string; client: Client; lignes: LigneDevis[]; reglages: Reglages; etat: Etat;
               envoyeLe: string | null; relances: string[]; signature: Signature | null; remplace: string | null };
type Client = { nom: string; telephone: string; adresse: string; ice: string | null };
function prochainNumero(annee: number, dernier: number): { numero: string; compteur: number }
function etatAffiche(d: Devis, maintenant: Date): Etat
function aRelancer(d: Devis, maintenant: Date): 'J3' | 'J7' | null
function signer(d: Devis, s: Signature): Devis            // lève si déjà signé ou brouillon vide
function nouvelleVersion(d: Devis, numero: string): Devis  // copie en brouillon, remplace = d.numero
```
- [ ] **Step 1: tests** : `prochainNumero(2026, 0)` → `DV-2026-0001`, compteur 1 ; `prochainNumero(2026, 41)` → `DV-2026-0042` ; envoyé le 01/12 → `aRelancer` null le 03/12, `J3` le 04/12, `J7` le 08/12 ; une relance faite à J3 → null jusqu'à J7 ; accepté ou refusé → jamais ; validité 30 j dépassée → `etatAffiche` = `expire` ; `signer` sur un devis signé lève ; `nouvelleVersion` garde les lignes, vide la signature, met `remplace`.
- [ ] **Steps 2-5:** FAIL → implémenter → PASS → commit.

### Task 4: Stockage dans le téléphone + données d'exemple

**Files:** Create `src/donnees/base.ts`, `src/donnees/exemple.ts` · Test `test/base.test.ts` (avec `fake-indexeddb/auto`)

**Interfaces:**
- Consumes: types des Tâches 2-3.
- Produces: `ouvrir(): Promise<Base>` ; `Base` = `{ artisan(): Promise<Artisan>; enregistrerArtisan(a) ; postes(): Promise<Poste[]>; enregistrerPoste(p); supprimerPoste(id); devis(): Promise<Devis[]>; enregistrerDevis(d); nouveauNumero(annee): Promise<string>; remettreDemo(): Promise<void> }` ; `type Artisan = { raison: string; telephone: string; adresse: string; ice: string; if: string; rc: string; patente: string; reglages: Reglages; messageEnvoi: string; messageRelance: string }`.
- [ ] **Step 1: tests** : premier `ouvrir()` charge l'exemple (≈ 25 postes sur 4 métiers, 4 clients, 5 devis dont 2 à relancer à la date du jour) ; `nouveauNumero` deux fois → 0001 puis 0002 ; **après `remettreDemo()` le compteur ne redescend pas** ; un `Devis` relu est identique à l'écrit (signature `Uint8Array` comprise).
- [ ] **Steps 2-5:** FAIL → implémenter (compteur rangé dans un magasin séparé que `remettreDemo` ne vide pas ; l'exemple date ses devis par rapport à aujourd'hui) → PASS → commit.

### Task 5: Le PDF, relu par Pointage

**Files:** Create `src/pdf/devis-pdf.ts` · Test `test/pdf.test.ts`

**Interfaces:**
- Consumes: `totaux`, `enLettres`, `formatDh`, `Devis`, `Artisan`.
- Produces: `devisPdf(d: Devis, a: Artisan): Promise<Uint8Array>`.
- [ ] **Step 1: tests** (relecture avec `lirePdf` + `lire` importés de `../../factures/src/moteur/`, pdfjs `legacy`) : pour les 5 devis d'exemple et 20 devis tirés au hasard (graine fixe, 1 à 40 lignes, libellés jusqu'à 160 caractères) → `type === 'devis'`, `numero` = celui du devis, `ht`/`ttc` = `totaux`, `lettres.accord === true`, `statut === 'verifiee'`. Non assujetti : `ht === ttc`, et la seule alerte tolérée est `tva_introuvable` (le constater, l'écrire dans MESURES.md). Un devis signé : la mention 43-20 est dans le texte. Plus de 20 lignes → 2 pages, rien de coupé (chaque libellé retrouvé en entier dans le texte relu).
- [ ] **Step 2:** FAIL → **Step 3:** implémenter avec pdf-lib, polices standard (Helvetica, accents WinAnsi), « Arrêté le présent devis à la somme de : … » pour que Pointage trouve les lettres → **Step 4:** PASS → **Step 5:** commit.

### Task 6: Signature au doigt

**Files:** Create `src/ui/signature.ts` · Test `test/signature.test.ts`

**Interfaces:** Produces `zoneSignature(canvas: HTMLCanvasElement): { vide(): boolean; effacer(): void; png(): Promise<Uint8Array> }` ; fonction pure testée `assezDeTrait(points: {x:number;y:number}[]): boolean` (au moins 20 points et 40 px de longueur cumulée : un tapotement n'est pas une signature).
- [ ] Tests de `assezDeTrait` (tapotement → false, vrai paraphe → true) → FAIL → implémenter (évènements `pointer*`, `touch-action: none`) → PASS → commit. Vérification à la main sur téléphone en Tâche 8.

### Task 7: Envoi et relance WhatsApp

**Files:** Create `src/envoi/whatsapp.ts` · Test `test/whatsapp.test.ts`

**Interfaces:** Produces `telephoneWa(s: string): string | null` ; `messageEnvoi(d: Devis, a: Artisan): string` ; `messageRelance(d: Devis, a: Artisan, niveau: 'J3' | 'J7'): string` ; `lienWa(tel: string | null, texte: string): string` ; `partager(pdf: Uint8Array, nom: string, texte: string): Promise<'partage' | 'repli'>`.
- [ ] **Tests** : `telephoneWa('06 12 34 56 78')`, `('+212612345678')`, `('0612-34-56-78')` → `212612345678` ; `('')` → null ; `lienWa(null, t)` → `https://wa.me/?text=…` ; les messages contiennent numéro, TTC formaté, validité, et les champs `{client}` `{numero}` `{montant}` des modèles de l'artisan sont remplacés. `partager` : si `navigator.canShare({files})` → Web Share, sinon téléchargement + ouverture de `lienWa` → `'repli'` (testé avec un `navigator` simulé).
- [ ] FAIL → implémenter → PASS → commit.

### Task 8: Les écrans (passe de design d'abord)

**Files:** Create `src/ui/*.ts`, `src/style.css`, `DESIGN.md`, `PRODUCT.md`

- [ ] **Step 1:** lancer la skill **impeccable** (et ui-ux-pro-max pour la palette) sur `PRODUCT.md` (repris de la spec §2-§5) ; écrire `DESIGN.md` ; montrer à Axel la direction avant de coder les écrans.
- [ ] **Step 2:** écrans : **Accueil** (bloc « à relancer » en tête, puis devis récents par état) ; **Nouveau devis** (client, postes choisis dans la grille par métier, quantité au clavier numérique, total en direct) ; **Aperçu** (PDF, Envoyer, Faire signer, Modifier) ; **Signature** (plein écran, nom du client, mention 43-20) ; **Grille** (ajouter / modifier / retirer un poste) ; **Réglages** (artisan, TVA, acompte, validité, messages, remise à zéro).
- [ ] **Step 3:** test Playwright `test/e2e/parcours.spec.ts` à 375 px : du lancement au PDF envoyé en mode repli, en moins de 15 actions ; relance d'un devis d'exemple ; signature (tracé simulé) → état « accepté ».
- [ ] **Step 4:** captures 375 px + 1440 px relues ; corrections de la passe impeccable ; commit.

### Task 9: Hors connexion et installation

**Files:** Create `public/manifest.webmanifest`, `public/icone-*.png`, `src/sw.ts` (service worker écrit à la main, pré-cache des fichiers du build) · Test `test/e2e/hors-ligne.spec.ts`

- [ ] Test Playwright : charger, `context.setOffline(true)`, recharger, créer et enregistrer un devis, produire son PDF → tout passe ; aucune requête vers un autre domaine pendant tout le parcours (écoute `page.on('request')`). FAIL → implémenter → PASS → commit.

### Task 10: Mesures, README, mise en ligne

**Files:** Create `outils/muter.mjs`, `MESURES.md`, `README.md`, `netlify.toml` (repris de Pointage)

- [ ] **Mutations** : au moins 10 (TVA par ligne au lieu du total, arrondi tronqué, « quatre-vingt » sans s, acompte sur HT, compteur qui redescend, J3 à J+2, signature sur devis signé acceptée, numéro réutilisé, téléphone sans indicatif, ligne vide comptée) ; chacune doit faire échouer `npm test` ; taux écrit dans MESURES.md avec la relecture Pointage (N devis, 0 désaccord).
- [ ] **README** : quoi / pour qui / ce que ça empêche / résultats chiffrés / limites (pas de synchro, relance non automatique, signature non légale) ; chiffres vérifiés contre MESURES.md.
- [ ] **Mise en ligne : seulement après l'accord d'Axel** — il crée `Yoh5/vitrine-devis` ; Netlify `souche-demo` (équipe aho-axel5) ; vérifier en ligne sur son téléphone (installation + hors ligne) ; puis couverture (`vitrines/_portfolio/faire_couvertures.py`) et fiche freelancer.ma.
