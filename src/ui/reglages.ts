/** Réglages : l'en-tête du devis, la TVA, l'acompte, la validité, les messages WhatsApp. */
import { h, picto, annoncer } from './dom';
import { confirmer } from './feuille';
import { etat, rafraichir } from './etat';

export function vueReglages(): HTMLElement {
  const a = structuredClone(etat.artisan);
  const champ = (libelle: string, valeur: string, poser: (v: string) => void, attrs: Record<string, unknown> = {}) =>
    h('label', { class: 'champ' }, h('span', {}, libelle), h('input', { value: valeur, ...attrs, oninput: (e: Event) => poser((e.target as HTMLInputElement).value) }));
  const zone = (libelle: string, valeur: string, poser: (v: string) => void) =>
    h('label', { class: 'champ' }, h('span', {}, libelle), h('textarea', { rows: 4, oninput: (e: Event) => poser((e.target as HTMLTextAreaElement).value) }, valeur));
  const erreur = h('p', { class: 'erreur', role: 'alert' });

  const enregistrer = async () => {
    if (!/^\d{15}$/.test(a.ice)) { erreur.textContent = 'L\'ICE compte 15 chiffres.'; return; }
    if (!(a.reglages.acompte >= 0 && a.reglages.acompte <= 100)) { erreur.textContent = 'L\'acompte est un pourcentage entre 0 et 100.'; return; }
    if (!(a.reglages.validiteJours >= 1 && a.reglages.validiteJours <= 365)) { erreur.textContent = 'La validité va de 1 à 365 jours.'; return; }
    erreur.textContent = '';
    await etat.base.enregistrerArtisan(a);
    annoncer('Réglages enregistrés. Ils valent pour les prochains devis.');
    await rafraichir();
  };

  return h('div', { class: 'page' },
    h('nav', { class: 'barre-outils', 'aria-label': 'Navigation' }, h('a', { class: 'bouton-texte', href: '#/' }, picto('retour'), 'Devis')),
    h('header', { class: 'entete' }, h('h1', { class: 'grand-titre' }, 'Réglages')),
    h('section', { class: 'section' }, h('h2', { class: 'titre-section' }, 'Votre entreprise, en tête du devis'),
      h('div', { class: 'feuille-blanche formulaire' },
        champ('Raison sociale', a.raison, (v) => { a.raison = v; }),
        champ('Téléphone', a.telephone, (v) => { a.telephone = v; }, { type: 'tel', inputmode: 'tel' }),
        champ('Adresse', a.adresse, (v) => { a.adresse = v; }),
        champ('ICE', a.ice, (v) => { a.ice = v.replace(/\s/g, ''); }, { inputmode: 'numeric' }),
        h('div', { class: 'duo' }, champ('IF', a.if, (v) => { a.if = v; }), champ('RC', a.rc, (v) => { a.rc = v; })),
        champ('Patente', a.patente, (v) => { a.patente = v; }),
      )),
    h('section', { class: 'section' }, h('h2', { class: 'titre-section' }, 'Conditions par défaut'),
      h('div', { class: 'feuille-blanche formulaire' },
        h('fieldset', { class: 'segment' }, h('legend', {}, 'TVA'),
          ...([[20, 'TVA 20 %'], [null, 'Non assujetti']] as const).map(([v, libelle]) => h('label', {},
            h('input', { type: 'radio', name: 'tva', checked: a.reglages.tva === v, onchange: () => { a.reglages.tva = v; } }), h('span', {}, libelle)))),
        h('div', { class: 'duo' },
          champ('Acompte (%)', String(a.reglages.acompte), (v) => { a.reglages.acompte = Number(v); }, { inputmode: 'numeric' }),
          champ('Validité (jours)', String(a.reglages.validiteJours), (v) => { a.reglages.validiteJours = Number(v); }, { inputmode: 'numeric' })),
      )),
    h('section', { class: 'section' }, h('h2', { class: 'titre-section' }, 'Messages WhatsApp'),
      h('div', { class: 'feuille-blanche formulaire' },
        zone('À l\'envoi', a.messageEnvoi, (v) => { a.messageEnvoi = v; }),
        zone('À la relance', a.messageRelance, (v) => { a.messageRelance = v; }),
        h('p', { class: 'aide' }, 'Remplacés automatiquement : {client} {numero} {montant} {validite} {date} {artisan}.'),
      )),
    erreur,
    h('div', { class: 'barre-bas' }, h('button', { class: 'bouton bouton-ruban', type: 'button', onclick: enregistrer }, 'Enregistrer les réglages')),
    h('footer', { class: 'pied' },
      h('button', { class: 'bouton-texte', type: 'button', onclick: () => confirmer('Remettre la démo à zéro ?',
        'Les devis, la grille et les réglages reviennent à l\'exemple. Les numéros déjà utilisés ne seront jamais réattribués.',
        'Remettre à zéro', async () => { await etat.base.remettreDemo(); annoncer('La démo est revenue à l\'exemple.'); await rafraichir(); }) },
        'Remettre la démo à zéro')),
  );
}
