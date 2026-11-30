/** Accueil : d'abord qui relancer, puis tous les devis ; « Nouveau devis » à portée de pouce. */
import { h, picto, annoncer } from './dom';
import { confirmer } from './feuille';
import { etat, aller, rafraichir, dh, ilYa, dateCourte } from './etat';
import { totaux } from '../moteur/devis';
import { aRelancer, etatAffiche, joursEntre, type Devis, type Etat as EtatDevis } from '../moteur/suivi';
import { lienWa, messageRelance, ouvrirFenetre, telephoneWa } from '../envoi/whatsapp';
import { marque, LIBELLE_ETAT } from './marques';

export function vueAccueil(): HTMLElement {
  const maintenant = new Date();
  const { devis, artisan } = etat;
  const relances = devis
    .map((d) => ({ d, niveau: aRelancer(d, maintenant) }))
    .filter((x): x is { d: Devis; niveau: 'J3' | 'J7' } => x.niveau !== null)
    .sort((a, b) => joursEntre(b.d.envoyeLe!, maintenant) - joursEntre(a.d.envoyeLe!, maintenant));
  const enAttente = devis.filter((d) => etatAffiche(d, maintenant) === 'envoye');
  const totalAttente = enAttente.reduce((t, d) => t + totaux(d.lignes, d.reglages).ttc, 0);

  const relancer = async (d: Devis, niveau: 'J3' | 'J7') => {
    if (!ouvrirFenetre(lienWa(telephoneWa(d.client.telephone), messageRelance(d, artisan, niveau)))) {
      annoncer('WhatsApp n’a pas pu s’ouvrir : la relance n’est pas comptée.'); return;
    }
    await etat.base.enregistrerDevis({ ...d, relances: [...d.relances, new Date().toISOString()] });
    annoncer(`Relance ouverte dans WhatsApp pour ${d.client.nom}.`);
    await rafraichir();
  };

  const nouveau = async () => {
    const numero = await etat.base.nouveauNumero(new Date().getFullYear());
    await etat.base.enregistrerDevis({
      numero, cree: new Date().toISOString(), client: { nom: '', telephone: '', adresse: '', ice: null }, lignes: [],
      reglages: { ...artisan.reglages }, etat: 'brouillon', envoyeLe: null, relances: [], signature: null, remplace: null,
    });
    await rafraichir();
    aller(`#/d/${numero}`);
  };

  return h('div', { class: 'page' },
    h('nav', { class: 'barre-outils', 'aria-label': 'Outils' },
      h('span', { class: 'marque-produit' }, 'Souche'),
      h('div', { class: 'barre-droite' },
        h('a', { class: 'bouton-texte', href: '#/grille' }, picto('grille'), 'Grille'),
        h('a', { class: 'bouton-texte', href: '#/reglages' }, picto('reglages'), 'Réglages'),
      ),
    ),
    h('header', { class: 'entete' },
      h('h1', { class: 'grand-titre' }, 'Devis'),
      h('p', { class: 'sous-titre' }, enAttente.length
        ? `${dh(totalAttente)} TTC en attente de réponse, sur ${enAttente.length} devis.`
        : 'Aucun devis en attente de réponse.'),
    ),

    relances.length > 0 && h('section', { class: 'section', 'aria-labelledby': 't-relancer' },
      h('h2', { id: 't-relancer', class: 'titre-section' }, 'À relancer', h('span', { class: 'compte' }, String(relances.length))),
      h('ol', { class: 'feuille-blanche liste horaires' }, ...relances.map(({ d, niveau }) => {
        const j = joursEntre(d.envoyeLe!, maintenant);
        return h('li', { class: 'rangee rangee-relance' },
          h('a', { class: 'rangee-lien', href: `#/d/${d.numero}` },
            h('span', { class: 'attente', 'aria-label': `${j} jours sans réponse` }, h('b', {}, String(j)), h('small', {}, 'jours')),
            h('span', { class: 'rangee-texte' },
              h('span', { class: 'rangee-titre' }, d.client.nom || 'Client à préciser'),
              h('span', { class: 'rangee-detail' }, `${dh(totaux(d.lignes, d.reglages).ttc)} · ${d.numero}`),
              h('span', { class: 'rangee-detail' }, `envoyé le ${dateCourte(d.envoyeLe!)}`),
            ),
          ),
          h('button', { class: 'bouton-pilule bouton-sombre', type: 'button', onclick: () => relancer(d, niveau),
            'aria-label': `Relancer ${d.client.nom} par WhatsApp` }, picto('whatsapp'), niveau === 'J7' ? '2e relance' : 'Relancer'),
        );
      })),
    ),

    h('section', { class: 'section', 'aria-labelledby': 't-tous' },
      h('h2', { id: 't-tous', class: 'titre-section' }, 'Tous les devis'),
      devis.length === 0
        ? h('p', { class: 'vide' }, 'Pas encore de devis. Le premier se fait en deux minutes : touchez « Nouveau devis ».')
        : h('ul', { class: 'feuille-blanche liste' }, ...devis.map((d) => rangeeDevis(d, etatAffiche(d, maintenant)))),
    ),

    h('footer', { class: 'pied' },
      h('p', {}, 'Démonstration — artisan et clients fictifs. Rien ne quitte ce téléphone : pas de compte, pas de serveur.'),
      h('button', { class: 'bouton-texte', type: 'button', onclick: () => confirmer('Remettre la démo à zéro ?',
        'Les devis, la grille et les réglages reviennent à l\'exemple. Les numéros déjà utilisés ne seront jamais réattribués.',
        'Remettre à zéro', async () => { await etat.base.remettreDemo(); annoncer('La démo est revenue à l\'exemple.'); await rafraichir(); }) },
        'Remettre la démo à zéro'),
    ),

    h('div', { class: 'barre-bas' },
      h('button', { class: 'bouton bouton-ruban', type: 'button', onclick: nouveau }, picto('plus'), 'Nouveau devis'),
    ),
  );
}

function rangeeDevis(d: Devis, e: EtatDevis): HTMLElement {
  const t = totaux(d.lignes, d.reglages);
  return h('li', { class: `rangee etat-${e}` },
    h('a', { class: 'rangee-lien', href: `#/d/${d.numero}` },
      marque(e),
      h('span', { class: 'rangee-texte' },
        h('span', { class: 'rangee-titre' }, d.client.nom || 'Client à préciser'),
        h('span', { class: 'rangee-detail' }, `${d.numero} · ${LIBELLE_ETAT[e]} · ${ilYa(d.cree)}`),
      ),
      h('span', { class: 'rangee-montant' }, dh(t.ttc)),
    ),
  );
}
