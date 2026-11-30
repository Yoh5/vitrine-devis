| mutation | fichier | résultat |
|---|---|---|
| TVA calculée ligne par ligne | `src/moteur/devis.ts` | tuée |
| montant de ligne tronqué au lieu d'arrondi | `src/moteur/devis.ts` | tuée |
| acompte calculé sur le HT | `src/moteur/devis.ts` | tuée |
| ligne vide comptée | `src/moteur/devis.ts` | tuée |
| « quatre-vingt » sans s en fin de nombre | `src/moteur/argent.ts` | tuée |
| « vingt-un » au lieu de « vingt et un » | `src/moteur/argent.ts` | tuée |
| le compteur de numéros n'avance pas (numéro réutilisé) | `src/donnees/base.ts` | tuée |
| numéro sur 3 chiffres | `src/moteur/suivi.ts` | tuée |
| relance à J+2 au lieu de J+3 | `src/moteur/suivi.ts` | tuée |
| un devis signé peut être re-signé | `src/moteur/suivi.ts` | tuée |
| téléphone sans indicatif 212 | `src/envoi/whatsapp.ts` | tuée |
| surface tronquée | `src/moteur/surface.ts` | tuée |
| cotes du libellé en mètres décimaux | `src/moteur/surface.ts` | tuée |
| PDF : ligne de TVA mal étiquetée | `src/pdf/devis-pdf.ts` | tuée |
| PDF : montant en lettres du HT au lieu du TTC | `src/pdf/devis-pdf.ts` | tuée |
| un devis envoyé reste modifiable | `src/moteur/suivi.ts` | tuée |
| une ligne à montant nul est acceptée | `src/moteur/devis.ts` | tuée |
| seconde relance sans attendre 4 jours | `src/moteur/suivi.ts` | tuée |
| le PDF imprime les lignes nulles | `src/pdf/devis-pdf.ts` | tuée |
| un tapotement vaut signature | `src/ui/signature.ts` | tuée |

**20/20 tuées.**
