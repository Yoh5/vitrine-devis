# Démo n°7 — devis d'artisan sur téléphone (conception)

30/11/2026 · statut : **APPROUVÉ par Axel le 30/11/2026** (avec la signature « bon pour accord » au doigt)

## 1. Intention

Démonstration pour le portfolio freelance (freelancer.ma) : prouver à un artisan ou à une petite entreprise du
bâtiment qu'on sait **automatiser son devis**. Même rôle que Pointage et Sakan : une démo en ligne, essayable en dix
secondes, citée dans les devis d'Axel. Origine : l'idée n°7 de la liste du 18/11 (offres réellement reçues :
menuiserie, artisans). Le client de l'offre menuiserie n'a pas répondu : l'outil est donc **générique**, pas lié à lui.

Choix d'Axel (29-30/11) : démo séparée du futur site d'entreprise (n°8) ; **l'artisan remplit lui-même le devis, sur son
téléphone, chez le client** (version A) ; **tout dans le téléphone, sans serveur** (voie 1).

## 2. Pour qui, dans quelle situation

Un artisan au Maroc (carreleur, plombier, peintre, électricien, menuisier…), seul ou avec une petite équipe. Il visite le
chantier, mesure, et aujourd'hui rédige le devis le soir, à la main ou sur Word. Sur place : téléphone à la main,
parfois **sans réseau**, parfois avec des gants. Il envoie et relance ses clients **par WhatsApp**.

## 3. Objectifs (ce qui fait le succès)

1. **Un devis en moins de 2 minutes sur le téléphone** à partir de sa grille de prix : choisir un poste (« pose de
   carrelage »), taper la quantité (24 m²), le prix et l'unité viennent de la grille, le total se calcule.
2. **Un PDF propre et juste** : en-tête de l'artisan (nom, téléphone, ICE, IF, RC, patente), client, numéro de devis
   continu (DV-2026-0001…), date, validité, lignes, total HT, TVA, TTC, **montant en lettres**, conditions (acompte,
   délai), mention « Devis gratuit » ou non.
3. **L'envoyer par WhatsApp** depuis le téléphone, PDF joint.
4. **Ne plus oublier de relancer** : chaque devis a un état (brouillon, envoyé, accepté, refusé, expiré) ; une liste
   « à relancer » montre les devis envoyés sans réponse depuis 3 jours, puis 7 jours ; un bouton ouvre WhatsApp avec le
   message de relance déjà rédigé.
5. **Sa grille de prix, modifiable** : postes groupés par métier, unité (m², ml, unité, forfait, heure), prix, et
   « fournitures comprises » ou « main-d'œuvre seule ».
6. **« Bon pour accord » signé au doigt, sur place** (choix d'Axel, 30/11) : le client signe sur l'écran du
   téléphone ; le devis passe à « accepté », la signature, son nom et la date/heure sont imprimés dans le PDF. Le PDF
   et l'écran disent clairement que ce n'est **pas** une signature électronique au sens de la loi 43-20 : c'est
   l'équivalent du « bon pour accord » manuscrit. Un devis signé n'est plus modifiable (le modifier = nouvelle version
   avec un nouveau numéro).
7. **Hors connexion** : installable sur l'écran d'accueil, tout fonctionne sans réseau sauf l'envoi WhatsApp lui-même.

## 4. Non-objectifs (v1)

- Comptes, synchronisation entre appareils, sauvegarde en ligne.
- Envoi ou relance **automatiques** (sans que l'artisan appuie) : impossible sans serveur ni WhatsApp Business payant.
- Facturation, paiement, signature électronique à valeur légale. (Transformer un devis accepté en facture = piste v2.)
- Interface en arabe ou en darija (le devis marocain se rédige en français ; à reconsidérer si une offre le demande).
- Côté client final qui demande une estimation (version B) : plus tard, éventuellement.

## 5. Anti-objectifs (échec même si « ça marche »)

- **Un seul chiffre faux** sur un PDF : total ≠ somme des lignes, TVA ≠ taux × HT, lettres ≠ chiffres.
- Des données qui partent vers un serveur (la démo doit pouvoir dire : « rien ne quitte votre téléphone »).
- Un look « modèle de facture Canva » interchangeable : chaque démo d'Axel a un univers unique.
- Prétendre la conformité juridique sans réserve : les mentions sont celles d'usage au Maroc, la démo le dit.
- Une démo qui demande un compte ou une installation pour être essayée.

## 6. Contraintes

- Même pile que Pointage (le choix délégué du 20/11) : **Vite + TypeScript sans framework**, hébergement Netlify
  (équipe perso `aho-axel5`), dépôt `Yoh5/vitrine-devis` créé PAR AXEL, public seulement avec son accord.
- Montants en **centimes entiers**, jamais en flottants.
- Données dans le téléphone : **IndexedDB** ; application web installable avec **service worker** (hors ligne).
- PDF produit dans le navigateur par une bibliothèque libre (pdf-lib, MIT, ou jsPDF, MIT : au constructeur de choisir,
  licence vérifiée, pas d'AGPL).
- Envoi : **Web Share API** avec le fichier PDF (Android Chrome le permet ; iOS Safari aussi depuis la v15) ; repli :
  téléchargement du PDF + lien `wa.me` avec le texte. Le constructeur vérifie sur un vrai téléphone Android au moins.
- Règle des démos : les captures et les tests passent sur mobile 375 px ET bureau.
- Toute interface passe par les skills de design (ui-ux-pro-max / impeccable) ; palette tirée du SUJET, contrastes
  mesurés.

## 7. Démarches envisagées (rappel du choix)

| | voie | pour | contre |
|---|---|---|---|
| **1 (retenue)** | tout dans le téléphone, sans serveur | hors ligne sur chantier ; relance par WhatsApp comme dans la vraie vie ; démo sans compte, gratuite | pas de synchronisation ; la relance n'est pas envoyée toute seule |
| 2 | application + comptes + base en ligne (Supabase, comme Sakan) | sauvegarde, accès ordinateur, relance e-mail automatique | connexion obligatoire pour essayer ; plus lourd ; l'artisan relance par WhatsApp, pas par e-mail |

Côté qui remplit : A (l'artisan) retenu ; B (le client final, estimation) et A+B écartés pour la v1.

## 8. La preuve (ce qui distingue la démo)

- **Moteur de calcul testé** (vitest) : totaux, arrondis, TVA, numérotation continue sans trou ni doublon, états et
  dates de relance, nombre → lettres.
- **Relecture croisée par Pointage** : chaque devis PDF produit par les tests est relu par le moteur de lecture de
  Pointage (`vitrines/factures/src/moteur/`) ; il doit sortir « pointé, tout tombe juste ». Deux moteurs écrits
  séparément qui s'accordent = un calcul vérifié, pas seulement affirmé. (Ce qui est réutilisé est copié ou importé,
  au choix du constructeur, sans modifier Pointage.)
- **Mutations** : casser volontairement le calcul (TVA, arrondi, lettres, numérotation) doit faire échouer les tests ;
  taux rapporté dans `MESURES.md`, comme pour Pointage et Sakan.

## 9. Décidé par moi (à corriger si besoin)

- **Artisan fictif de démonstration** : une entreprise de **rénovation** multi-métiers (carrelage, plomberie, peinture,
  électricité), nom et identifiants fictifs, « démonstration » écrit dans l'en-tête du PDF et dans le pied de page.
  Pourquoi : une grille multi-métiers montre que l'outil sert à n'importe quel artisan.
- **Données d'exemple au premier lancement** : la grille (≈ 25 postes réalistes, prix marocains plausibles), 4 clients,
  5 devis dans des états différents dont 2 « à relancer » ; bouton « remettre la démo à zéro ».
- **TVA** : 20 % par défaut ; option « non assujetti à la TVA » (fréquente chez les petits artisans, auto-entrepreneurs)
  qui retire la TVA et l'écrit sur le devis. Calcul de la TVA sur le **total HT** (pas ligne par ligne), arrondi au
  centime.
- **Validité** 30 jours par défaut ; **acompte** 30 % par défaut ; les deux réglables.
- **Messages WhatsApp** (envoi et relance) en français, modifiables dans les réglages.
- **Univers visuel** (proposition, à valider par la skill de design puis par Axel) : le **carnet de devis à souches**
  autocopiant de l'artisan — papier carbone bleu, souche détachable, mètre ruban jaune pour les quantités. Nom de
  travail : **« Souche »**.

## 10. Laissé au constructeur

Choix précis de la bibliothèque PDF ; structure des fichiers ; le détail des écrans ; le libellé exact des postes de la
grille ; la stratégie du service worker ; le format d'export/sauvegarde éventuel (fichier JSON) — à condition de
respecter §3, §5 et §6.

## 11. Fini quand

Démo en ligne (après accord d'Axel), essayée par lui sur son propre téléphone ; tests + relecture par Pointage +
mutations au vert et chiffrés dans `MESURES.md` ; README vérifié ; fiche ajoutée au portfolio freelancer.ma avec sa
couverture.
