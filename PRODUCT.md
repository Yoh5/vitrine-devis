# Product

<!-- impeccable:product-schema 1 -->

## Platform

web (application web installable, hors connexion), **mobile d'abord** (375 px), utilisable sur ordinateur.

## Stack

Délégué (30/11/2026) : **Vite + TypeScript sans framework**, comme Pointage. Tout dans le téléphone : IndexedDB, PDF produit par pdf-lib, service worker. Aucun serveur, aucune API, aucune donnée envoyée. Hébergement Netlify.

## Users

**Un artisan au Maroc** (carreleur, plombier, peintre, électricien, menuisier…), seul ou avec une petite équipe. Il visite le chantier, mesure, et aujourd'hui rédige ses devis le soir, à la main ou sur Word. Sur place : téléphone à la main, parfois sans réseau, parfois au soleil, parfois avec des gants ou les mains sales. Il envoie et relance ses clients **par WhatsApp**. Il n'est pas « à l'aise avec l'informatique » : il doit tout comprendre sans mode d'emploi.

Second public : **les prospects d'Axel** (artisans, PME du bâtiment) qui ouvrent la démo depuis un devis freelancer.ma et doivent comprendre en dix secondes ce que l'outil leur fait gagner.

## Product Purpose

Démonstration d'un service freelance : faire un **devis juste en moins de 2 minutes, sur le chantier**, à partir de sa grille de prix ; le faire **signer au doigt** (« bon pour accord », pas une signature électronique légale) ; l'**envoyer par WhatsApp** ; ne plus **oublier de relancer** (liste « à relancer » à 3 puis 7 jours). Succès : un artisan ouvre la démo, fait un devis d'exemple et le voit en PDF en moins de deux minutes, sans aide.

## Positioning

**Souche** (nom de travail, fictif) : le carnet de devis à souches de l'artisan, devenu juste et sans oubli. Chaque devis est recompté par un second moteur écrit séparément (celui de Pointage) : 0 alerte sur 25 devis de test. Rien ne quitte le téléphone.

## Operating Context

Extérieur, lumière forte, une main ; réseau absent ou faible ; montants en dirhams « 1 234,50 DH » ; TVA 20 % ou « non assujetti » ; ICE, IF, RC, patente ; devis en français. Artisan et clients de la démo fictifs, écrit partout.

## Capabilities and Constraints

- Gros éléments tactiles (≥ 48 px), clavier numérique pour les quantités, contraste fort (lecture au soleil).
- Hors connexion complet sauf l'envoi WhatsApp.
- Pas d'interface en arabe en v1 (le devis marocain se rédige en français).
- Aucune requête vers un autre domaine (polices hébergées sur le site).
- Univers visuel unique (règle des démos d'Axel) : proposition = le carnet de devis à souches autocopiant (papier carbone bleu, souche détachable, mètre ruban jaune pour les quantités). Palette tirée du sujet, contrastes mesurés.

## Brand commitments

- **30/11/2026, Axel** : « un choix qui se rapproche un peu du design des sites d'Apple » ; il délègue le reste. Retenu : le **calepinage** (quantités dessinées à l'échelle avec leurs cotes, comme une fiche technique) rendu avec la **retenue d'Apple** : fond clair, grande typographie système, beaucoup d'air, un seul accent.
