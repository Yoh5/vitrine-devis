/** Feuille modale (dialog natif : piège du focus, Échap, retour au déclencheur). */
import { h } from './dom';

export type Feuille = { fermer: () => void; corps: HTMLElement };

export function ouvrirFeuille(titre: string, contenu: (f: Feuille) => Node, opts: { pleine?: boolean; action?: string } = {}): Feuille {
  const corps = h('div', { class: 'feuille-corps' });
  const dlg = h('dialog', { class: 'feuille' + (opts.pleine ? ' feuille-pleine' : ''), 'aria-labelledby': 'feuille-titre' },
    h('div', { class: 'feuille-poignee', 'aria-hidden': 'true' }),
    h('header', { class: 'feuille-tete' },
      h('button', { class: 'bouton-texte', type: 'button', onclick: () => fermer() }, 'Annuler'),
      h('h2', { id: 'feuille-titre', class: 'feuille-titre' }, titre),
      h('span', { class: 'feuille-equilibre', 'aria-hidden': 'true' }),
    ),
    corps,
  );
  const fermer = () => {
    dlg.classList.add('sortie');
    const fin = () => { dlg.close(); dlg.remove(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) fin();
    else setTimeout(fin, 180);
  };
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); fermer(); });
  // ne fermer que sur un toucher HORS de la feuille (le fond) : les marges intérieures appartiennent aussi au <dialog>
  dlg.addEventListener('click', (e) => {
    if (e.target !== dlg) return;
    const r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fermer();
  });
  const f = { fermer, corps };
  corps.append(contenu(f));
  document.body.append(dlg);
  dlg.showModal();
  return f;
}

/** Demande de confirmation pour une action qu'on ne peut pas défaire. */
export function confirmer(titre: string, texte: string, libelle: string, siOui: () => void) {
  ouvrirFeuille(titre, (f) => h('div', { class: 'pile' },
    h('p', { class: 'texte-secondaire' }, texte),
    h('button', { class: 'bouton bouton-danger', type: 'button', onclick: () => { f.fermer(); siOui(); } }, libelle),
  ));
}
