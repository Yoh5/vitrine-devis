/** Un devis : le client, les travaux dessinés à l'échelle, les totaux, puis signer, envoyer, relancer. */
import { h, picto, annoncer } from './dom';
import { ouvrirFeuille, type Feuille } from './feuille';
import { dessinLongueur, dessinSurface } from './calepinage';
import { marque, LIBELLE_ETAT } from './marques';
import { zoneSignature } from './signature';
import { etat, aller, rafraichir, dh, qte, date } from './etat';
import { lignesValides, quantiteRetenue, totaux, type LigneDevis, type Poste } from '../moteur/devis';
import { lireQuantite } from '../moteur/argent';
import { libelleCote, surface } from '../moteur/surface';
import { aRelancer, etatAffiche, modifiable, nouvelleVersion, signer, type Client, type Devis } from '../moteur/suivi';
import { devisPdf, MENTION_SIGNATURE } from '../pdf/devis-pdf';
import { lienWa, messageEnvoi, messageRelance, ouvrirFenetre, partager, telephoneWa } from '../envoi/whatsapp';

const UNITE_LONGUE: Record<string, string> = { 'm²': 'm²', ml: 'm', u: 'unité(s)', forfait: 'forfait', h: 'heure(s)' };

async function enregistrer(d: Devis) {
  await etat.base.enregistrerDevis(d);
  await rafraichir();
}

export function vueEditeur(numero: string): HTMLElement {
  const d = etat.devis.find((x) => x.numero === numero);
  if (!d) return h('div', { class: 'page' }, h('p', { class: 'vide' }, `Le devis ${numero} n'existe pas.`), h('a', { class: 'bouton-texte', href: '#/' }, 'Retour aux devis'));
  const e = etatAffiche(d, new Date());
  const verrou = !modifiable(d);
  preparerPdf(d);   // prêt AVANT le toucher : le partage s'ouvre sans attente (iPhone exige un geste « frais »)
  const t = totaux(d.lignes, d.reglages);
  const valides = lignesValides(d.lignes);
  const pret = valides.length > 0 && d.client.nom.trim() !== '';
  const niveau = aRelancer(d, new Date());

  return h('div', { class: 'page page-editeur' },
    h('nav', { class: 'barre-outils', 'aria-label': 'Navigation' },
      h('a', { class: 'bouton-texte', href: '#/' }, picto('retour'), 'Devis'),
      h('span', { class: 'barre-etat' }, marque(e), LIBELLE_ETAT[e]),
    ),
    h('header', { class: 'entete entete-devis' },
      h('h1', { class: 'titre-devis' }, d.numero),
      h('p', { class: 'sous-titre' }, `Établi le ${date(d.cree)} · valable ${d.reglages.validiteJours} jours`
        + (d.remplace ? ` · remplace ${d.remplace}` : '')),
    ),

    // ------------------------------------------------ client
    h('section', { class: 'section', 'aria-labelledby': 't-client' },
      h('h2', { id: 't-client', class: 'titre-section' }, 'Client'),
      h('button', { class: 'feuille-blanche carte-client', type: 'button', disabled: verrou, onclick: () => feuilleClient(d) },
        d.client.nom
          ? h('span', { class: 'rangee-texte' },
              h('span', { class: 'rangee-titre' }, d.client.nom),
              h('span', { class: 'rangee-detail' }, [d.client.telephone, d.client.adresse].filter(Boolean).join(' · ')))
          : h('span', { class: 'rangee-titre a-faire' }, 'Choisir le client'),
        !verrou && picto('crayon'),
      ),
    ),

    // ------------------------------------------------ travaux
    h('section', { class: 'section', 'aria-labelledby': 't-travaux' },
      h('h2', { id: 't-travaux', class: 'titre-section' }, 'Travaux'),
      d.lignes.length === 0
        ? h('p', { class: 'vide' }, 'Ajoutez un poste de votre grille : la quantité se dessine à l\'échelle.')
        : h('ul', { class: 'feuille-blanche liste' }, ...d.lignes.map((l, i) => rangeeLigne(d, l, i, t.lignes[i], t.ht, verrou))),
      !verrou && h('button', { class: 'bouton bouton-contour', type: 'button', onclick: () => feuillePostes(d) }, picto('plus'), 'Ajouter un poste'),
    ),

    // ------------------------------------------------ totaux
    h('section', { class: 'section', 'aria-label': 'Totaux' },
      h('dl', { class: 'feuille-blanche totaux' },
        h('div', {}, h('dt', {}, 'Total HT'), h('dd', {}, dh(t.ht))),
        d.reglages.tva !== null
          ? h('div', {}, h('dt', {}, `TVA ${d.reglages.tva} %`), h('dd', {}, dh(t.tva)))
          : h('div', {}, h('dt', {}, 'TVA'), h('dd', {}, 'non assujetti')),
        h('div', { class: 'total-ttc' }, h('dt', {}, d.reglages.tva !== null ? 'Total TTC' : 'Net à payer'), h('dd', {}, dh(t.ttc))),
        h('div', { class: 'total-acompte' }, h('dt', {}, `Acompte à la commande (${d.reglages.acompte} %)`), h('dd', {}, dh(t.acompte))),
      ),
    ),

    // ------------------------------------------------ bon pour accord
    d.signature && h('section', { class: 'section', 'aria-labelledby': 't-accord' },
      h('h2', { id: 't-accord', class: 'titre-section' }, 'Bon pour accord'),
      h('figure', { class: 'feuille-blanche cachet-bloc' },
        h('img', { class: 'signature-image', alt: `Signature de ${d.signature.nom}`, src: URL.createObjectURL(new Blob([d.signature.png as BlobPart], { type: 'image/png' })) }),
        h('figcaption', {},
          h('span', { class: 'cachet' }, 'Accepté'),
          h('span', { class: 'rangee-titre' }, d.signature.nom),
          h('span', { class: 'rangee-detail' }, `Signé le ${new Date(d.signature.le).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Casablanca' })}`),
          h('span', { class: 'mention' }, MENTION_SIGNATURE),
        ),
      ),
    ),

    // ------------------------------------------------ actions : le jaune désigne la SEULE prochaine étape
    h('section', { class: 'section actions', 'aria-label': 'Actions' }, ...actions(d, pret, verrou, niveau, valides.length > 0)),
  );
}

function actions(d: Devis, pret: boolean, verrou: boolean, niveau: 'J3' | 'J7' | null, aDesLignes: boolean): (Node | false)[] {
  type Action = { cle: string; libelle: string; icone: Parameters<typeof picto>[0]; faire: () => void; actif: boolean };
  const possibles: Action[] = [];
  if (niveau) possibles.push({ cle: 'relancer', libelle: niveau === 'J7' ? 'Relancer une 2e fois' : 'Relancer par WhatsApp', icone: 'whatsapp', faire: () => relancer(d, niveau), actif: true });
  if (!d.envoyeLe) possibles.push({ cle: 'envoyer', libelle: 'Envoyer par WhatsApp', icone: 'whatsapp', faire: () => envoyer(d), actif: pret });
  if (!d.signature && d.etat !== 'refuse' && etatAffiche(d, new Date()) !== 'expire') possibles.push({ cle: 'signer', libelle: 'Faire signer « bon pour accord »', icone: 'signer', faire: () => feuilleSignature(d), actif: pret });
  if (d.envoyeLe) possibles.push({ cle: 'renvoyer', libelle: 'Renvoyer le PDF par WhatsApp', icone: 'whatsapp', faire: () => envoyer(d), actif: pret });
  const [premiere, ...autres] = possibles;
  return [
    !pret && !verrou && h('p', { class: 'aide' }, !d.client.nom.trim() ? 'Choisissez le client pour pouvoir envoyer ou faire signer.' : 'Ajoutez au moins un poste.'),
    !!premiere && h('button', { class: 'bouton bouton-ruban', type: 'button', disabled: !premiere.actif, onclick: premiere.faire }, picto(premiere.icone), premiere.libelle),
    ...autres.map((x) => h('button', { class: 'bouton bouton-contour', type: 'button', disabled: !x.actif, onclick: x.faire }, picto(x.icone), x.libelle)),
    h('button', { class: 'bouton-texte bouton-large', type: 'button', disabled: !aDesLignes, onclick: () => apercu(d) }, picto('pdf'), 'Voir le PDF'),
    d.etat === 'envoye' && h('div', { class: 'duo duo-texte' },
      h('button', { class: 'bouton-texte', type: 'button', onclick: () => enregistrer({ ...d, etat: 'accepte' }).then(() => annoncer('Marqué accepté.')) }, 'Marquer accepté'),
      h('button', { class: 'bouton-texte', type: 'button', onclick: () => enregistrer({ ...d, etat: 'refuse' }).then(() => annoncer('Marqué refusé.')) }, 'Marquer refusé')),
    verrou && h('button', { class: 'bouton-texte bouton-large', type: 'button', onclick: () => versionSuivante(d) }, picto('crayon'), 'Modifier (crée une nouvelle version)'),
  ];
}

function rangeeLigne(d: Devis, l: LigneDevis, i: number, montant: number, ht: number, verrou: boolean): HTMLElement {
  const part = ht > 0 ? Math.max(2, Math.round((montant / ht) * 100)) : 0;
  const contenu = [
    l.cotes ? h('span', { class: 'mini' }, dessinSurface(l.cotes[0], l.cotes[1], l.quantite, { largeurMax: 56, hauteurMax: 44, mini: true }),
        h('span', { class: 'mini-cote' }, `${(l.cotes[0] / 100).toFixed(2).replace('.', ',')} × ${(l.cotes[1] / 100).toFixed(2).replace('.', ',')}`))
      : h('span', { class: 'quantite-pastille' }, qte(l.quantite)),
    h('span', { class: 'rangee-texte' },
      h('span', { class: 'rangee-titre' }, l.libelle),
      h('span', { class: 'ligne-chiffres' },
        h('span', { class: 'rangee-detail' }, `${qte(l.quantite)} ${l.unite} × ${dh(l.prix)}`),
        h('span', { class: 'rangee-montant' }, dh(montant))),
      // la longueur dit la quantité : la part de la ligne dans le total, au ruban
      h('span', { class: 'ruban', 'aria-hidden': 'true' }, h('span', { style: `width:${part}%` })),
    ),
  ];
  return h('li', { class: 'rangee rangee-ligne' }, verrou
    ? h('div', { class: 'rangee-lien' }, ...contenu)
    : h('button', { class: 'rangee-lien', type: 'button', onclick: () => feuilleQuantite(d, null, i), 'aria-label': `Modifier : ${l.libelle}` }, ...contenu));
}

// ------------------------------------------------------------------ client
function feuilleClient(d: Devis) {
  const connus = new Map<string, Client>();
  for (const x of etat.devis) if (x.client.nom && !connus.has(x.client.nom)) connus.set(x.client.nom, x.client);
  ouvrirFeuille('Client', (f) => {
    const champs = { nom: d.client.nom, telephone: d.client.telephone, adresse: d.client.adresse, ice: d.client.ice ?? '' };
    const champ = (cle: keyof typeof champs, libelle: string, attrs: Record<string, unknown> = {}) =>
      h('label', { class: 'champ' }, h('span', {}, libelle),
        h('input', { value: champs[cle], ...attrs, oninput: (ev: Event) => { champs[cle] = (ev.target as HTMLInputElement).value; } }));
    const valider = async () => {
      if (!champs.nom.trim()) { annoncer('Le nom du client est nécessaire.'); return; }
      f.fermer();
      await enregistrer({ ...d, client: { nom: champs.nom.trim(), telephone: champs.telephone.trim(), adresse: champs.adresse.trim(), ice: champs.ice.trim() || null } });
    };
    return h('div', { class: 'pile' },
      connus.size > 0 && h('div', { class: 'pile-serree' },
        h('h3', { class: 'titre-petit' }, 'Clients déjà servis'),
        h('ul', { class: 'feuille-blanche liste' }, ...[...connus.values()].map((c) => h('li', { class: 'rangee' },
          h('button', { class: 'rangee-lien', type: 'button', onclick: async () => { f.fermer(); await enregistrer({ ...d, client: { ...c } }); } },
            h('span', { class: 'rangee-texte' }, h('span', { class: 'rangee-titre' }, c.nom), h('span', { class: 'rangee-detail' }, c.telephone)))))),
      ),
      h('h3', { class: 'titre-petit' }, connus.size ? 'Ou un nouveau client' : 'Nouveau client'),
      champ('nom', 'Nom', { autocomplete: 'name', required: true }),
      champ('telephone', 'Téléphone (WhatsApp)', { type: 'tel', inputmode: 'tel', autocomplete: 'tel', placeholder: '06 12 34 56 78' }),
      champ('adresse', 'Adresse du chantier', { autocomplete: 'street-address' }),
      champ('ice', 'ICE (entreprise, facultatif)', { inputmode: 'numeric', maxlength: 15 }),
      h('button', { class: 'bouton bouton-ruban', type: 'button', onclick: valider }, 'Enregistrer le client'),
    );
  });
}

// ------------------------------------------------------------------ postes et quantités
function feuillePostes(d: Devis) {
  ouvrirFeuille('Ajouter un poste', (f) => {
    const liste = h('div', { class: 'pile' });
    const dessiner = (filtre: string) => {
      const q = filtre.trim().toLowerCase();
      const metiers = new Map<string, Poste[]>();
      for (const p of etat.postes) {
        if (q && !`${p.libelle} ${p.metier}`.toLowerCase().includes(q)) continue;
        metiers.set(p.metier, [...(metiers.get(p.metier) ?? []), p]);
      }
      liste.replaceChildren(...(metiers.size === 0 ? [h('p', { class: 'vide' }, 'Aucun poste ne correspond. Ajoutez-le dans votre grille.')] : []),
        ...[...metiers].map(([metier, postes]) => h('div', { class: 'pile-serree' },
          h('h3', { class: 'titre-petit' }, metier),
          h('ul', { class: 'feuille-blanche liste' }, ...postes.map((p) => h('li', { class: 'rangee' },
            h('button', { class: 'rangee-lien', type: 'button', onclick: () => { f.fermer(); feuilleQuantite(d, p, null); } },
              h('span', { class: 'rangee-texte' }, h('span', { class: 'rangee-titre' }, p.libelle),
                h('span', { class: 'rangee-detail' }, p.fournitures ? 'fournitures comprises' : 'main-d\'œuvre seule')),
              h('span', { class: 'rangee-montant' }, `${dh(p.prix)} / ${p.unite}`))))),
        )));
    };
    dessiner('');
    return h('div', { class: 'pile' },
      h('input', { class: 'recherche', type: 'search', placeholder: 'Chercher un poste (carrelage, prise…)', 'aria-label': 'Chercher un poste',
        oninput: (ev: Event) => dessiner((ev.target as HTMLInputElement).value) }),
      liste);
  }, { pleine: true });
}

/** La signature de Souche : la quantité se tape en cotes et se dessine à l'échelle, le montant suit. */
function feuilleQuantite(d: Devis, poste: Poste | null, index: number | null) {
  const existante = index !== null ? d.lignes[index] : null;
  const base = poste
    ? { libelle: poste.libelle, unite: poste.unite, prix: poste.prix }
    : { libelle: existante!.libelle.replace(/ — \d+ × \d+ cm$/, ''), unite: existante!.unite, prix: existante!.prix };
  const enSurface = base.unite === 'm²';
  const fr = (c: number) => (c / 100).toFixed(2).replace('.', ',');
  let longueur = existante?.cotes ? fr(existante.cotes[0]) : '';
  let largeur = existante?.cotes ? fr(existante.cotes[1]) : '';
  let directe = existante && !existante.cotes ? qte(existante.quantite) : enSurface ? '' : base.unite === 'ml' ? '' : '1';
  let modeDirect = enSurface && !!existante && !existante.cotes;

  ouvrirFeuille(existante ? 'Modifier la quantité' : 'Quantité', (f: Feuille) => {
    const zoneDessin = h('div', { class: 'zone-dessin' });
    const resultat = h('p', { class: 'resultat', 'aria-live': 'polite' });
    const erreur = h('p', { class: 'erreur', role: 'alert' });
    const bouton = h('button', { class: 'bouton bouton-ruban', type: 'button' }, existante ? 'Mettre à jour' : 'Ajouter au devis') as HTMLButtonElement;
    const champs = h('div', { class: 'champs-cotes' });

    const calculer = (): { quantite: number; cotes?: [number, number] } | null => {
      if (enSurface && !modeDirect) {
        const L = lireQuantite(longueur), l = lireQuantite(largeur);
        if (L === null || l === null) return null;
        const q = surface(L, l);
        return quantiteRetenue(q, base.prix) ? { quantite: q, cotes: [L, l] } : null;
      }
      const q = lireQuantite(directe);
      return q !== null && quantiteRetenue(q, base.prix) ? { quantite: q } : null;
    };
    const maj = () => {
      const r = calculer();
      const saisies = enSurface && !modeDirect ? [longueur, largeur] : [directe];
      const malEcrit = saisies.some((v) => v.trim() !== '' && lireQuantite(v) === null);
      const toutRempli = saisies.every((v) => v.trim() !== '');
      erreur.textContent = malEcrit ? 'Un nombre avec deux chiffres après la virgule au plus (ex. 4,50).'
        : toutRempli && !r ? 'Cette quantité donne un montant nul : vérifiez les chiffres.' : '';
      if (enSurface && !modeDirect) {
        const L = lireQuantite(longueur) ?? 0, l = lireQuantite(largeur) ?? 0;
        zoneDessin.replaceChildren(L && l ? dessinSurface(L, l, surface(L, l)) : h('p', { class: 'dessin-attente' }, 'Tapez la longueur et la largeur : la pièce se dessine à l\'échelle.'));
      } else if (base.unite === 'ml') {
        const L = lireQuantite(directe) ?? 0;
        zoneDessin.replaceChildren(L ? dessinLongueur(L) : h('p', { class: 'dessin-attente' }, 'Tapez la longueur en mètres.'));
      } else zoneDessin.replaceChildren();
      resultat.textContent = r ? `${qte(r.quantite)} ${base.unite} × ${dh(base.prix)} = ${dh(Math.round((r.quantite * base.prix) / 100))}` : `${dh(base.prix)} / ${base.unite}`;
      bouton.disabled = !r;
    };
    const entree = (libelle: string, valeur: () => string, poser: (v: string) => void, autofocus = false) =>
      h('label', { class: 'champ champ-cote' }, h('span', {}, libelle),
        h('input', { inputmode: 'decimal', enterkeyhint: 'done', autocomplete: 'off', value: valeur(), autofocus,
          oninput: (ev: Event) => { poser((ev.target as HTMLInputElement).value); maj(); } }));
    const dessinerChamps = () => {
      champs.replaceChildren(...(enSurface && !modeDirect
        ? [entree('Longueur (m)', () => longueur, (v) => { longueur = v; }, true), h('span', { class: 'fois', 'aria-hidden': 'true' }, '×'), entree('Largeur (m)', () => largeur, (v) => { largeur = v; })]
        : [entree(`Quantité (${UNITE_LONGUE[base.unite]})`, () => directe, (v) => { directe = v; }, true)]));
      maj();
    };
    dessinerChamps();

    bouton.addEventListener('click', async () => {
      const r = calculer();
      if (!r) return;
      const ligne: LigneDevis = { libelle: r.cotes ? libelleCote(base.libelle, r.cotes[0], r.cotes[1]) : base.libelle, unite: base.unite, quantite: r.quantite, prix: base.prix, ...(r.cotes ? { cotes: r.cotes } : {}) };
      const lignes = [...d.lignes];
      if (index !== null) lignes[index] = ligne; else lignes.push(ligne);
      f.fermer();
      await enregistrer({ ...d, lignes });
    });

    return h('div', { class: 'pile' },
      h('div', { class: 'poste-choisi' }, h('h3', {}, base.libelle), h('p', { class: 'rangee-detail' }, `${dh(base.prix)} / ${base.unite}`)),
      zoneDessin,
      champs,
      erreur,
      enSurface && h('button', { class: 'bouton-texte', type: 'button', onclick: () => { modeDirect = !modeDirect; dessinerChamps(); } },
        modeDirect ? 'Saisir les cotes (longueur × largeur)' : 'Saisir la surface directement'),
      resultat,
      bouton,
      existante && h('button', { class: 'bouton-texte bouton-danger-texte', type: 'button', onclick: async () => {
        f.fermer();
        await enregistrer({ ...d, lignes: d.lignes.filter((_, i) => i !== index) });
        annoncer('Ligne retirée.');
      } }, picto('poubelle'), 'Retirer cette ligne'),
    );
  });
}

// ------------------------------------------------------------------ signature
function feuilleSignature(d: Devis) {
  ouvrirFeuille('Bon pour accord', (f) => {
    let nom = d.client.nom;
    const t = totaux(d.lignes, d.reglages);
    const canvas = h('canvas', { class: 'toile', 'aria-label': 'Zone de signature : signez avec le doigt' });
    const valider = h('button', { class: 'bouton bouton-cachet', type: 'button', disabled: true }, 'Valider la signature') as HTMLButtonElement;
    let zone: ReturnType<typeof zoneSignature>;
    const maj = () => { valider.disabled = !zone || zone.vide() || !nom.trim(); };
    requestAnimationFrame(() => {
      zone = zoneSignature(canvas);
      canvas.addEventListener('pointerup', maj);
    });
    valider.addEventListener('click', async () => {
      if (zone.vide() || !nom.trim()) return;
      const signe = signer(d, { nom: nom.trim(), le: new Date().toISOString(), png: await zone.png() });
      f.fermer();
      await enregistrer(signe);
      document.querySelector('.cachet')?.classList.add('tombe');
      annoncer(`Devis ${d.numero} accepté par ${nom.trim()}.`);
    });
    return h('div', { class: 'pile' },
      h('p', { class: 'rappel' }, `Je donne mon accord pour le devis ${d.numero}, d'un montant de `, h('b', {}, `${dh(t.ttc)} ${d.reglages.tva !== null ? 'TTC' : ''}`), '.'),
      h('label', { class: 'champ' }, h('span', {}, 'Nom du signataire'),
        h('input', { value: nom, autocomplete: 'name', oninput: (ev: Event) => { nom = (ev.target as HTMLInputElement).value; maj(); } })),
      h('div', { class: 'cadre-toile' }, canvas, h('span', { class: 'ligne-signature', 'aria-hidden': 'true' }, 'Signez ici')),
      h('button', { class: 'bouton-texte', type: 'button', onclick: () => { zone.effacer(); maj(); } }, 'Effacer'),
      h('p', { class: 'mention' }, MENTION_SIGNATURE),
      valider,
    );
  }, { pleine: true });
}

// ------------------------------------------------------------------ PDF, envoi, relance, version
const pret = new Map<string, { cle: string; pdf: Uint8Array }>();
const cleDe = (d: Devis) => JSON.stringify([d, etat.artisan], (_k, v) => (v instanceof Uint8Array ? v.length : v));

/** Le PDF du devis tel qu'il est, fabriqué dès l'affichage et gardé tant que rien ne change. */
function preparerPdf(d: Devis) {
  const cle = cleDe(d);
  if (pret.get(d.numero)?.cle === cle) return;
  void devisPdf(d, etat.artisan).then((pdf) => pret.set(d.numero, { cle, pdf }));
}
async function pdfDe(d: Devis): Promise<Uint8Array> {
  const p = pret.get(d.numero);
  return p && p.cle === cleDe(d) ? p.pdf : devisPdf(d, etat.artisan);
}

async function apercu(d: Devis) {
  const pdf = await pdfDe(d);
  const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }));
  if (!ouvrirFenetre(url)) annoncer('Le navigateur a bloqué l’ouverture du PDF : touchez de nouveau « Voir le PDF ».');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function envoyer(d: Devis) {
  const pdf = await pdfDe(d);
  const r = await partager(pdf, `Devis ${d.numero}.pdf`, messageEnvoi(d, etat.artisan), telephoneWa(d.client.telephone));
  if (r === 'annule') return;
  if (r === 'bloque') { annoncer('WhatsApp n’a pas pu s’ouvrir (fenêtre bloquée) : le devis n’est pas marqué envoyé. Touchez de nouveau « Envoyer ».'); return; }
  if (d.etat === 'brouillon') await enregistrer({ ...d, etat: 'envoye', envoyeLe: new Date().toISOString() });
  annoncer(r === 'partage' ? `Devis ${d.numero} partagé.` : `PDF téléchargé ; WhatsApp s'ouvre avec le message pour ${d.client.nom}.`);
}

async function relancer(d: Devis, niveau: 'J3' | 'J7') {
  if (!ouvrirFenetre(lienWa(telephoneWa(d.client.telephone), messageRelance(d, etat.artisan, niveau)))) {
    annoncer('WhatsApp n’a pas pu s’ouvrir : la relance n’est pas comptée.'); return;
  }
  await enregistrer({ ...d, relances: [...d.relances, new Date().toISOString()] });
  annoncer(`Relance ouverte dans WhatsApp pour ${d.client.nom}.`);
}

async function versionSuivante(d: Devis) {
  const numero = await etat.base.nouveauNumero(new Date().getFullYear());
  await enregistrer(nouvelleVersion(d, numero));
  annoncer(`Nouvelle version ${numero} : ${d.numero} reste tel qu'il a été signé.`);
  aller(`#/d/${numero}`);
}
