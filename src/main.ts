import './style.css';
import { charger, surRendu } from './ui/etat';
import { demanderPersistance } from './donnees/base';
import { vueAccueil } from './ui/accueil';
import { vueEditeur } from './ui/editeur';
import { vueGrille } from './ui/grille';
import { vueReglages } from './ui/reglages';

const app = document.getElementById('app')!;
let derniere = '';

function rendre() {
  const route = location.hash || '#/';
  const m = route.match(/^#\/d\/(.+)$/);
  const vue = m ? vueEditeur(decodeURIComponent(m[1])) : route === '#/grille' ? vueGrille() : route === '#/reglages' ? vueReglages() : vueAccueil();
  const memeVue = route === derniere;
  const defilement = window.scrollY;
  app.replaceChildren(vue);
  if (memeVue) window.scrollTo(0, defilement); else window.scrollTo(0, 0);
  derniere = route;
  document.title = (m ? `Devis ${decodeURIComponent(m[1])}` : route === '#/grille' ? 'Grille de prix' : route === '#/reglages' ? 'Réglages' : 'Devis') + ' · Souche';
}

surRendu(rendre);
window.addEventListener('hashchange', rendre);
await charger();
rendre();
void demanderPersistance();

// l'hébergeur (Netlify) ajoute un badge en bas à droite : la barre du bas et les annonces remontent au-dessus de lui
const badge = () => { if (document.querySelector('script[data-nf-variant], #nl-badge-frame')) document.documentElement.classList.add('badge-hebergeur'); };
badge();
window.addEventListener('load', badge);

if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js');
