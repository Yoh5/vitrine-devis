# Mesures — Souche (30/11/2026)

Tout se relance : `npm test` (moteur, 2 096 tests), `npx playwright test` (5 parcours dans Edge), `node outils/muter.mjs` (mutations).

## 1. Le calcul est vérifié par un second moteur, écrit séparément

Le moteur de LECTURE de Pointage (`vitrines/factures/src/moteur/`, écrit le 20/11 pour contrôler des factures reçues) relit
chaque devis PDF produit par Souche.

| relecture | devis | résultat |
|---|---|---|
| 5 devis d'exemple + 20 devis tirés au hasard (1 à 40 lignes, libellés jusqu'à 160 caractères, 1 sur 5 non assujetti) | 25 | type, numéro, HT, TTC, TVA, montant en lettres identiques ; **0 alerte** sur les 20 devis avec TVA ; sur les 5 non assujettis, aucune alerte non plus (Pointage reconnaît la mention « non assujetti ») |
| libellés cotés, dont un coupé sur deux lignes | 1 | 0 alerte, 0 ligne fantôme |
| devis signé (signature, mention loi 43-20) | 1 | vérifié |

**Montant en lettres** : 2 012 montants (12 pièges + 2 000 tirés, graine fixe) écrits par Souche et relus par Pointage :
2 012 identiques. Exclu et déclaré : exactement 1 000 000 DH (« un million **de** dirhams », français correct que le lecteur
de Pointage ne sait pas lire).

## 2. Ce que les tests ont trouvé pendant la construction

- **Ligne fantôme** : un libellé coté « — 4,50 × 5,40 m » fait lire « 5,40 » comme un montant ; coupé sur deux lignes, il
  crée une ligne à 5,40 DH chez Pointage. Corrigé : cotes en centimètres entiers (« 450 × 540 cm »). Test vu rouge puis vert.
- **Feuille qui se ferme seule** : toucher la marge intérieure d'une feuille la fermait. Corrigé. Le premier test de
  régression passait même sans correctif (il regardait avant la fin de l'animation) : renforcé, vu rouge sans correctif.
- **Orthographe** : la campagne de mutations a montré qu'écrire « vingt-un » ne faisait échouer aucun test (et Pointage
  l'aurait relu sans broncher). Test ajouté.

## 3. Mutations : 20 / 20 tuées

Chaque défaut est injecté seul ; la suite de tests doit échouer. Détail : `outils/mutations.md`.
Couverts : TVA ligne par ligne, arrondi tronqué, acompte sur le HT, ligne vide comptée, « quatre-vingt » sans s,
« vingt-un », numéro réutilisé, numéro sur 3 chiffres, relance à J+2, re-signature, téléphone sans indicatif, surface
tronquée, cotes en mètres décimaux, ligne de TVA mal étiquetée, lettres du HT au lieu du TTC, tapotement pris pour signature.
Plus, après la relecture indépendante : devis envoyé encore modifiable, ligne à montant nul acceptée, seconde relance
sans attente, lignes nulles imprimées. Première campagne : 15/16 (survivante « vingt-un », test ajouté, puis 16/16) ;
20/20 après la relecture.

## 3 bis. Relecture indépendante (30/11) : ce qu'elle a trouvé, ce qui est corrigé

Un relecteur neuf a lu tout le code : 0 critique, 4 importants, 13 mineurs. Corrigés, chacun avec un test vu rouge
puis vert (`test/revue.test.ts`) :
- une quantité donnant un montant nul (0,05 × 0,05 m) entrait dans le devis et le PDF : refusée, jamais imprimée ;
- un devis envoyé ou accepté se modifiait sous son propre numéro : verrouillé, la modification crée une nouvelle version ;
- les données pouvaient être effacées par le navigateur (numéros réutilisés ensuite) : persistance demandée ;
- un envoi bloqué par le navigateur était compté comme envoyé : il ne l'est plus, et le PDF est fabriqué avant le
  toucher (le partage s'ouvre sans attente) ;
- relevés de « mineur » à « gênant » : relance réaffichée le lendemain d'une relance tardive (corrigé : 4 jours
  d'écart) ; nom d'entreprise long ou mot très long chevauchant « DEVIS » ou la colonne Qté (corrigé : coupure) ;
  écran entier relu par les lecteurs d'écran à chaque enregistrement (corrigé).
Restent notés, non corrigés : comptage des jours en UTC (décalage d'une heure la nuit), montants ≥ 1 milliard de DH
mal écrits en lettres, double ouverture au premier lancement, fuite de petites adresses d'images, double toucher qui crée
un brouillon vide, validations des réglages, devis expiré encore signable, numéro de téléphone illisible non signalé,
cache du service worker indexé sur les noms de fichiers.

## 4. Parcours dans un vrai navigateur (Edge, 390 × 844)

| parcours | résultat |
|---|---|
| du lancement au devis signé et envoyé : client, poste tracé 4,50 × 5,40 (dessin vérifié), total 3 499,20 DH, signature au doigt, PDF téléchargé et WhatsApp ouvert sur 212612345678 | **13 gestes** (objectif < 15) |
| relance depuis l'accueil | message de relance ouvert, la rangée disparaît |
| quantité « 4,555 » | signalée, bouton bloqué, jamais arrondie |
| marge d'une feuille / fond | la marge ne ferme pas, le fond ferme |
| hors connexion après une première visite | devis créé, chiffré (907,20 DH) et PDF produit sans réseau ; **0 requête hors du site** pendant tout le parcours |

## 5. Contrastes (calculés, WCAG)

Encre sur feuille 16,8:1 · gris secondaire 5,07:1 (feuille) / 4,66:1 (sol) · encre sur jaune ruban 11,1:1 ·
violet cachet 8,1:1 · rouge d'erreur 6,6:1.

## 6. Limites (non mesurées ou non couvertes)

- Partage natif (Web Share avec fichier) testé par simulation ; le vrai partage sur un téléphone Android/iPhone reste à
  essayer à la main.
- Données dans le navigateur : persistance demandée, pas d'export ; un navigateur peut encore les effacer.
- Un nom de client en écriture arabe s'imprime « ? » dans le PDF (police standard WinAnsi) : pas de police Unicode embarquée en v1.
- Pas de synchronisation entre appareils, relance non automatique, signature qui n'est pas une signature électronique
  légale (loi 43-20) : choix de conception, écrits dans l'appli et le PDF.
