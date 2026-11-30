/** Données de démonstration : artisan, clients et chantiers FICTIFS. Les dates sont relatives à aujourd'hui. */
import type { Poste, LigneDevis } from '../moteur/devis';
import type { Client, Devis } from '../moteur/suivi';
import { libelleCote, surface } from '../moteur/surface';

export type Artisan = {
  raison: string; telephone: string; adresse: string; ice: string; if: string; rc: string; patente: string;
  reglages: { tva: 20 | null; acompte: number; validiteJours: number };
  messageEnvoi: string; messageRelance: string;
};

export const ARTISAN: Artisan = {
  raison: 'Dar Bennis Rénovation (démonstration)',
  telephone: '06 00 00 00 00',
  adresse: '12, rue Imam Malik, Agdal, Rabat',
  ice: '000000000000099', if: '00000099', rc: 'Rabat 000099', patente: '00000099',
  reglages: { tva: 20, acompte: 30, validiteJours: 30 },
  messageEnvoi:
    'Bonjour {client}, voici notre devis {numero} pour un montant de {montant} DH TTC, valable {validite} jours. ' +
    'Je reste à votre disposition pour toute question. {artisan}',
  messageRelance:
    'Bonjour {client}, je reviens vers vous au sujet du devis {numero} ({montant} DH TTC) envoyé le {date}. ' +
    'Avez-vous pu le regarder ? Je peux l\'ajuster si besoin. {artisan}',
};

const P = (metier: string, n: number, libelle: string, unite: Poste['unite'], dh: number, fournitures = false): Poste =>
  ({ id: `${metier.slice(0, 3).toLowerCase()}-${n}`, metier, libelle, unite, prix: dh * 100, fournitures });

export const POSTES: Poste[] = [
  P('Carrelage', 1, 'Pose de carrelage au sol (main-d\'œuvre)', 'm²', 120),
  P('Carrelage', 2, 'Pose de faïence murale (main-d\'œuvre)', 'm²', 140),
  P('Carrelage', 3, 'Dépose de l\'ancien carrelage et évacuation', 'm²', 40),
  P('Carrelage', 4, 'Ragréage du sol', 'm²', 60),
  P('Carrelage', 5, 'Plinthes posées', 'ml', 35),
  P('Carrelage', 6, 'Fourniture et pose de carrelage 60×60', 'm²', 280, true),
  P('Plomberie', 1, 'Remplacement d\'un mitigeur', 'u', 250),
  P('Plomberie', 2, 'Pose d\'un WC suspendu avec bâti', 'u', 1200),
  P('Plomberie', 3, 'Pose d\'un lavabo et raccordement', 'u', 450),
  P('Plomberie', 4, 'Réseau d\'alimentation en PER', 'ml', 90, true),
  P('Plomberie', 5, 'Débouchage de canalisation', 'forfait', 350),
  P('Plomberie', 6, 'Pose d\'un chauffe-eau électrique 80 L', 'u', 600),
  P('Peinture', 1, 'Peinture des murs, deux couches', 'm²', 45, true),
  P('Peinture', 2, 'Peinture de plafond', 'm²', 50, true),
  P('Peinture', 3, 'Enduit de lissage', 'm²', 30, true),
  P('Peinture', 4, 'Peinture de façade', 'm²', 70, true),
  P('Peinture', 5, 'Tadelakt', 'm²', 450, true),
  P('Peinture', 6, 'Protection et nettoyage du chantier', 'forfait', 300),
  P('Électricité', 1, 'Pose d\'une prise de courant', 'u', 120, true),
  P('Électricité', 2, 'Pose d\'un interrupteur', 'u', 100, true),
  P('Électricité', 3, 'Création d\'un point lumineux', 'u', 150, true),
  P('Électricité', 4, 'Tableau électrique 8 modules', 'u', 1500, true),
  P('Électricité', 5, 'Tirage de câble sous gaine', 'ml', 25, true),
  P('Électricité', 6, 'Diagnostic et recherche de panne', 'h', 200),
  P('Électricité', 7, 'Mise à la terre', 'forfait', 800, true),
];

export const CLIENTS: Client[] = [
  { nom: 'Mme Fatima Alaoui', telephone: '06 12 34 56 78', adresse: 'Résidence Al Andalous, Agdal, Rabat', ice: null },
  { nom: 'Café Nour SARL', telephone: '05 37 00 00 00', adresse: 'Avenue Mohammed V, Salé', ice: '000000000000088' },
  { nom: 'M. Karim Tazi', telephone: '+212 661 23 45 67', adresse: 'Lotissement Wifaq, Témara', ice: null },
  { nom: 'M. Youssef Bennani', telephone: '0670-11-22-33', adresse: 'Rue Abou Bakr Seddik, Maârif, Casablanca', ice: null },
];

const L = (p: Poste, quantite: number): LigneDevis => ({ libelle: p.libelle, unite: p.unite, quantite, prix: p.prix });
const poste = (id: string) => POSTES.find((p) => p.id === id)!;
/** Une ligne en m² tracée par ses cotes (centièmes de m), comme dans l'appli. */
const C = (p: Poste, longueur: number, largeur: number): LigneDevis =>
  ({ libelle: libelleCote(p.libelle, longueur, largeur), unite: p.unite, quantite: surface(longueur, largeur), prix: p.prix, cotes: [longueur, largeur] });

/** Les 5 devis d'exemple ; `numeros` vient du compteur (jamais réutilisé). */
export function devisExemple(numeros: string[], maintenant = new Date()): Devis[] {
  const ilYa = (jours: number, heure = 10) => {
    const d = new Date(maintenant);
    d.setUTCDate(d.getUTCDate() - jours);
    d.setUTCHours(heure, 0, 0, 0);
    return d.toISOString();
  };
  const reglages = { ...ARTISAN.reglages };
  const commun = { reglages, relances: [] as string[], signature: null, remplace: null };
  return [
    { ...commun, numero: numeros[0], cree: ilYa(4, 9), client: CLIENTS[0], etat: 'envoye', envoyeLe: ilYa(4),
      lignes: [C(poste('car-3'), 250, 260), C(poste('car-2'), 370, 500), L(poste('plo-2'), 100), L(poste('plo-3'), 100), L(poste('plo-1'), 100)] },
    { ...commun, numero: numeros[1], cree: ilYa(9, 9), client: CLIENTS[1], etat: 'envoye', envoyeLe: ilYa(9), relances: [ilYa(5, 11)],
      lignes: [L(poste('pei-6'), 100), L(poste('pei-3'), 8500), L(poste('pei-1'), 8500), L(poste('pei-2'), 6200)] },
    { ...commun, numero: numeros[2], cree: ilYa(12, 9), client: CLIENTS[2], etat: 'accepte', envoyeLe: ilYa(12),
      lignes: [L(poste('éle-4'), 100), L(poste('éle-5'), 4200), L(poste('éle-1'), 1200), L(poste('éle-3'), 600), L(poste('éle-7'), 100)] },
    { ...commun, numero: numeros[3], cree: ilYa(0, 8), client: CLIENTS[3], etat: 'brouillon', envoyeLe: null,
      lignes: [C(poste('car-6'), 600, 540), L(poste('car-5'), 2400)] },
    { ...commun, numero: numeros[4], cree: ilYa(20, 9), client: CLIENTS[3], etat: 'refuse', envoyeLe: ilYa(20),
      lignes: [L(poste('pei-5'), 1400), L(poste('pei-6'), 100)] },
  ];
}
