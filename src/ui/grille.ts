/** La grille de prix de l'artisan : ses postes, par métier, modifiables. */
import { h, picto, annoncer } from './dom';
import { ouvrirFeuille } from './feuille';
import { etat, rafraichir, dh } from './etat';
import { lirePrix } from '../moteur/argent';
import type { Poste, Unite } from '../moteur/devis';

const UNITES: Unite[] = ['m²', 'ml', 'u', 'forfait', 'h'];

export function vueGrille(): HTMLElement {
  const metiers = new Map<string, Poste[]>();
  for (const p of etat.postes) metiers.set(p.metier, [...(metiers.get(p.metier) ?? []), p]);
  return h('div', { class: 'page' },
    h('nav', { class: 'barre-outils', 'aria-label': 'Navigation' }, h('a', { class: 'bouton-texte', href: '#/' }, picto('retour'), 'Devis')),
    h('header', { class: 'entete' },
      h('h1', { class: 'grand-titre' }, 'Grille de prix'),
      h('p', { class: 'sous-titre' }, `${etat.postes.length} postes. Le prix est repris dans chaque nouveau devis ; un devis déjà fait ne change pas.`)),
    ...[...metiers].map(([metier, postes]) => h('section', { class: 'section' },
      h('h2', { class: 'titre-section' }, metier),
      h('ul', { class: 'feuille-blanche liste' }, ...postes.map((p) => h('li', { class: 'rangee' },
        h('button', { class: 'rangee-lien', type: 'button', onclick: () => feuillePoste(p) },
          h('span', { class: 'rangee-texte' }, h('span', { class: 'rangee-titre' }, p.libelle),
            h('span', { class: 'rangee-detail' }, p.fournitures ? 'fournitures comprises' : 'main-d\'œuvre seule')),
          h('span', { class: 'rangee-montant' }, `${dh(p.prix)} / ${p.unite}`))))))),
    h('div', { class: 'barre-bas' },
      h('button', { class: 'bouton bouton-ruban', type: 'button', onclick: () => feuillePoste(null) }, picto('plus'), 'Ajouter un poste')),
  );
}

function feuillePoste(p: Poste | null) {
  ouvrirFeuille(p ? 'Modifier le poste' : 'Nouveau poste', (f) => {
    const v = { metier: p?.metier ?? 'Carrelage', libelle: p?.libelle ?? '', unite: p?.unite ?? 'm²', prix: p ? (p.prix / 100).toFixed(2).replace('.', ',') : '', fournitures: p?.fournitures ?? false };
    const erreur = h('p', { class: 'erreur', role: 'alert' });
    const enregistrer = async () => {
      const prix = lirePrix(v.prix);
      if (!v.libelle.trim()) { erreur.textContent = 'Le libellé est nécessaire.'; return; }
      if (!/^\p{L}/u.test(v.libelle.trim())) { erreur.textContent = 'Commencez le libellé par un mot (« Pose de 2 portes », pas « 2 portes »).'; return; }
      if (prix === null || prix === 0) { erreur.textContent = 'Un prix en dirhams, deux chiffres après la virgule au plus (ex. 120 ou 18,50).'; return; }
      await etat.base.enregistrerPoste({ id: p?.id ?? `poste-${Date.now()}`, metier: v.metier.trim() || 'Divers', libelle: v.libelle.trim(), unite: v.unite as Unite, prix, fournitures: v.fournitures });
      f.fermer();
      annoncer('Grille enregistrée.');
      await rafraichir();
    };
    return h('div', { class: 'pile' },
      h('label', { class: 'champ' }, h('span', {}, 'Libellé'), h('input', { value: v.libelle, oninput: (e: Event) => { v.libelle = (e.target as HTMLInputElement).value; } })),
      h('label', { class: 'champ' }, h('span', {}, 'Métier'), h('input', { value: v.metier, list: 'metiers', oninput: (e: Event) => { v.metier = (e.target as HTMLInputElement).value; } })),
      h('datalist', { id: 'metiers' }, ...[...new Set(etat.postes.map((x) => x.metier))].map((m) => h('option', { value: m }))),
      h('div', { class: 'duo' },
        h('label', { class: 'champ' }, h('span', {}, 'Prix (DH)'), h('input', { inputmode: 'decimal', value: v.prix, oninput: (e: Event) => { v.prix = (e.target as HTMLInputElement).value; } })),
        h('label', { class: 'champ' }, h('span', {}, 'Unité'), h('select', { onchange: (e: Event) => { v.unite = (e.target as HTMLSelectElement).value as Unite; } },
          ...UNITES.map((u) => h('option', { value: u, selected: u === v.unite }, u))))),
      h('label', { class: 'bascule' }, h('input', { type: 'checkbox', role: 'switch', checked: v.fournitures, onchange: (e: Event) => { v.fournitures = (e.target as HTMLInputElement).checked; } }), h('span', {}, 'Fournitures comprises')),
      erreur,
      h('button', { class: 'bouton bouton-ruban', type: 'button', onclick: enregistrer }, 'Enregistrer'),
      p && h('button', { class: 'bouton-texte bouton-danger-texte', type: 'button', onclick: async () => {
        await etat.base.supprimerPoste(p.id); f.fermer(); annoncer('Poste retiré de la grille.'); await rafraichir();
      } }, picto('poubelle'), 'Retirer de la grille'),
    );
  });
}
