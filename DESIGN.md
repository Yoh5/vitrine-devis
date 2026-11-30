---
name: Souche
description: Le devis de l'artisan, fait sur le chantier ; les quantités dessinées à l'échelle.
colors:
  fond: "#F5F5F7"
  feuille: "#FFFFFF"
  encre: "#1D1D1F"
  gris: "#6E6E73"
  filet: "#D2D2D7"
  ruban: "#FFCC00"
  ruban-presse: "#F0B800"
  piece: "#FFF8D6"
  cachet: "#5B3C9E"
  alerte: "#B42318"
typography:
  display:
    fontFamily: "Public Sans, -apple-system, SF Pro Text, Roboto, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Public Sans, -apple-system, SF Pro Text, Roboto, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Public Sans, -apple-system, SF Pro Text, Roboto, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Public Sans, -apple-system, SF Pro Text, Roboto, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.47
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  label:
    fontFamily: "Public Sans, -apple-system, SF Pro Text, Roboto, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.35
rounded:
  champ: "12px"
  feuille: "18px"
  modale: "22px"
  pilule: "980px"
spacing:
  marge: "16px"
  marge-large: "24px"
  section: "36px"
  pile: "16px"
components:
  button-primary:
    backgroundColor: "{colors.ruban}"
    textColor: "{colors.encre}"
    rounded: "{rounded.pilule}"
    height: "54px"
    padding: "0 22px"
  button-primary-hover:
    backgroundColor: "{colors.ruban-presse}"
  button-secondary:
    backgroundColor: "{colors.feuille}"
    textColor: "{colors.encre}"
    rounded: "{rounded.pilule}"
    height: "54px"
  button-dark-pill:
    backgroundColor: "{colors.encre}"
    textColor: "{colors.feuille}"
    rounded: "{rounded.pilule}"
    height: "44px"
    padding: "0 16px"
  button-signature:
    backgroundColor: "{colors.cachet}"
    textColor: "{colors.feuille}"
    rounded: "{rounded.pilule}"
    height: "54px"
  sheet-list:
    backgroundColor: "{colors.feuille}"
    rounded: "{rounded.feuille}"
  input:
    backgroundColor: "{colors.feuille}"
    textColor: "{colors.encre}"
    rounded: "{rounded.champ}"
    height: "50px"
    padding: "12px 14px"
---

# Design System: Souche

## Overview

**Creative North Star: "La fiche technique du chantier"**

Souche dessine les quantités. Une surface tapée en cotes (4,50 × 5,40) se trace à l'échelle, avec ses lignes de cote fléchées et un carreau de 50 cm réel, comme le plan de pose d'un carreleur ou la fiche technique d'un produit. Tout le reste se tait autour de ce dessin : un sol gris très clair, des feuilles blanches posées dessus, une grande typographie, beaucoup d'air. C'est la retenue des sites d'Apple (choix d'Axel, 30/11/2026) au service d'un outil de chantier.

L'écran sert un artisan au soleil, d'une main : contrastes forts, cibles de 44 à 54 px, une seule action jaune par écran. Le jaune est celui du mètre ruban ; il désigne la prochaine étape, rien d'autre. Le violet du cachet n'apparaît qu'une fois le devis signé.

**Key Characteristics:**
- Les quantités en m² se dessinent à l'échelle, cotes comprises ; une ligne de devis garde son croquis.
- Une seule action jaune par écran : la prochaine étape.
- Les états sont des marques dessinées (pointillé, flèche, coche, barre, horloge), jamais une couleur seule.
- Feuilles blanches sans ombre sur sol gris ; seule la barre du bas flotte, floutée.

## Colors

Neutres d'Apple, un accent de chantier, une couleur de preuve.

### Primary
- **Jaune ruban** (#FFCC00) : l'action principale (pilule pleine, encre dessus à 11,1:1), la pastille du nombre à relancer, le ruban de part dans le total, la pièce dessinée.

### Secondary
- **Violet cachet** (#5B3C9E) : uniquement le devis signé — cachet « Accepté », coche d'état accepté, bouton de validation de signature. 8,1:1 sur la feuille.

### Neutral
- **Encre** (#1D1D1F) : texte, traits de la pièce dessinée, boutons sombres. 16,8:1 sur la feuille.
- **Gris** (#6E6E73) : texte secondaire et valeurs de cote. 5,07:1 sur la feuille, 4,66:1 sur le sol.
- **Filet** (#D2D2D7) : séparateurs, contours de champs, lignes de signature. Jamais du texte.
- **Sol** (#F5F5F7) : fond de page et des feuilles modales.
- **Feuille** (#FFFFFF) : listes, cartes client, totaux, champs.
- **Pièce** (#FFF8D6) : remplissage de la surface dessinée.
- **Alerte** (#B42318) : erreurs de saisie et action destructive. 6,57:1.

### Named Rules
**La règle du seul jaune.** Un écran n'a qu'un bouton jaune : la prochaine étape (relancer, sinon envoyer, sinon faire signer). Les autres actions sont en contour ou en texte.
**La règle du cachet.** Le violet prouve qu'un humain a signé. Il n'apparaît nulle part ailleurs.

## Typography

**Police :** Public Sans (OFL, hébergée sur le site), repli -apple-system / SF Pro / Roboto. Chiffres tabulaires partout.

**Character :** une grotesque neutre et précise ; la hiérarchie vient de la taille et de la graisse, pas d'une seconde famille.

### Hierarchy
- **Display** (700, 40 px, 56 px dès 720 px de large, interligne 1,08, -0,035em) : titres de page (« Devis », « Grille de prix »).
- **Headline** (700, 22 px, -0,02em) : titres de section ; surface dans le dessin ; total TTC à 28 px.
- **Title** (600, 17 px) : nom du client, libellé de ligne, boutons.
- **Body** (400, 17 px, interligne 1,47) : texte courant, champs.
- **Label** (600, 15 px) : étiquettes de champ, détails de rangée (400), cotes du dessin (600, 13 px).

## Layout

Colonne unique de 680 px au plus, centrée ; marges de 16 px (24 px dès 720 px). Sections espacées de 36 px, titre de section 12 px au-dessus de sa feuille. Rangées de 64 px minimum (12 × 16 px de rembourrage). Barre du bas fixe, au-dessus de la zone sûre, avec l'action principale à portée de pouce. Sur ordinateur, la même colonne, les feuilles modales deviennent des panneaux centrés.

## Elevation & Depth

Plat par défaut : la profondeur vient du contraste sol gris / feuille blanche. Deux exceptions fonctionnelles : la barre du bas (fond translucide flouté, filet supérieur) et les feuilles modales (voile noir 32 % derrière). Le segment actif du sélecteur de TVA porte une ombre douce de 1 px.

## Shapes

Feuilles 18 px, feuilles modales 22 px (haut seulement sur téléphone), champs 12 px, boutons en pilule. Les dessins de calepinage restent à angles droits : c'est un plan, pas une carte.

## Components

- **Bouton principal** : pilule jaune, 54 px, texte encre 600 ; enfoncé = léger rétrécissement (0,985).
- **Bouton contour** : pilule blanche, contour intérieur encre 1,5 px.
- **Pilule sombre** : 44 px, pour « Relancer » dans une rangée.
- **Rangée** : marque d'état (28 px) ou croquis, titre 17/600, détail 15/400 gris, montant 600 à droite ; filet entre rangées.
- **Rangée « À relancer »** : première colonne = jours d'attente en grand (26/700), classées du plus long au plus court, comme un tableau d'horaires.
- **Ligne de devis** : croquis de la pièce (56 × 44) avec ses cotes dessous, ou pastille de quantité ; ruban jaune de 4 px proportionnel à la part de la ligne dans le total HT.
- **Calepinage** : pièce à l'échelle, remplissage pièce, trait encre 1,5 px, carreau de 50 cm, lignes de cote grises fléchées avec attaches, surface au centre (22/700).
- **Feuille modale** : <dialog> natif, poignée, « Annuler » à gauche, titre centré ; se ferme par Échap, Annuler ou un toucher hors de la feuille seulement.
- **Cachet** : « Accepté » violet, cadre 2 px, incliné de -4° ; tombe une fois (0,42 s) quand la signature est validée.
- **Annonce** : bandeau sombre en bas, 3,2 s, jamais d'alerte bloquante pour une action courante.

## Do's and Don'ts

- **Do** dessiner toute quantité en m² à l'échelle quand ses cotes sont connues.
- **Do** écrire les cotes d'un libellé en centimètres entiers (« 450 × 540 cm ») : un « 5,40 » serait lu comme un montant.
- **Do** garder une seule action jaune par écran.
- **Don't** utiliser le violet hors du devis signé.
- **Don't** signaler un état par la couleur seule : chaque état a sa marque dessinée.
- **Don't** ajouter d'ombres portées aux feuilles ni de cartes imbriquées.
