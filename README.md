<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
    <img alt="vitrine-devis" src="docs/logo-light.svg" width="520">
  </picture>
</p>

<p align="center"><b>Le devis de l'artisan, fait sur le chantier : quantités à l'échelle, signé au doigt, hors connexion.</b></p>

<p align="center">
  <a href="https://souche-devis.netlify.app"><img alt="démo: en ligne" src="https://img.shields.io/badge/d%C3%A9mo-en%20ligne-a16207?style=for-the-badge&labelColor=1f2328"></a>
  <img alt="hors connexion: oui" src="https://img.shields.io/badge/hors%20connexion-oui-3a4048?style=for-the-badge&labelColor=1f2328">
</p>

<p align="center">
  <a href="#pour-qui-et-ce-que-ça-empêche">Pour qui</a> •
  <a href="#résultats-détail-et-commandes-dans-mesuresmd">Résultats</a> •
  <a href="#lancer">Lancer</a>
</p>

**Démonstration** (artisan et clients fictifs) d'un outil de devis pour artisans au Maroc : carreleurs, plombiers,
peintres, électriciens. Le devis se fait **sur le téléphone, chez le client**, en moins de deux minutes.

- **Les quantités se dessinent** : on tape les cotes de la pièce (4,50 × 5,40), elle se trace à l'échelle et la
  surface entre dans le devis (24,30 m²).
- **Un devis juste** : HT, TVA 20 % (ou « non assujetti »), TTC, acompte, montant en lettres, numérotation continue,
  ICE / IF / RC / patente de l'artisan.
- **Signé au doigt** sur place (« bon pour accord » — ce n'est pas une signature électronique au sens de la loi 43-20,
  et l'appli le dit).
- **Envoyé par WhatsApp**, PDF joint ; **relances** proposées à 3 puis 7 jours, message déjà rédigé.
- **Hors connexion**, installable sur l'écran d'accueil ; **rien ne quitte le téléphone** (pas de compte, pas de serveur).

## Pour qui, et ce que ça empêche

Pour l'artisan qui rédige ses devis le soir et oublie de relancer. L'outil empêche : un total faux (HT + TVA ≠ TTC,
lettres ≠ chiffres), un numéro de devis réutilisé, un devis envoyé, accepté ou signé modifié après coup (le modifier crée une nouvelle
version), un client oublié (liste « à relancer »).

## Résultats (détail et commandes dans [MESURES.md](MESURES.md))

- **27 devis relus par un second moteur écrit séparément** (celui de Pointage, qui contrôle des factures reçues) :
  **0 alerte** ; 2 012 montants en lettres relus à l'identique.
- **20 / 20 mutations tuées** : chaque erreur de calcul injectée volontairement fait échouer les tests.
- **13 gestes** du lancement au devis signé et envoyé (parcours testé dans Edge) ; **0 requête** hors du site,
  y compris hors connexion.

## Limites

Pas de synchronisation entre appareils ni d'export ; les données vivent dans le navigateur (persistance demandée, mais un navigateur peut encore les effacer) ; la relance n'est pas envoyée toute seule (c'est l'artisan qui appuie) ; un nom
en écriture arabe s'imprime « ? » dans le PDF ; le partage natif a été testé par simulation, à essayer sur un vrai
téléphone.

## Lancer

```bash
npm install
npm run dev            # http://localhost:5173
npm test               # moteur : 2 096 tests (relecture par Pointage comprise : ../factures doit être présent)
npx playwright test    # 5 parcours dans Edge (déjà installé, aucun navigateur téléchargé)
node outils/muter.mjs  # mutations
```

Vite + TypeScript sans framework, pdf-lib (MIT), IndexedDB, service worker produit au build. Police Public Sans (OFL).
Conception : `docs/2026-11-30-devis-artisan-design.md` ; système visuel : `DESIGN.md`.
