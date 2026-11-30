import { describe, expect, it } from 'vitest';
import { enLettres, formatDh, lirePrix, lireQuantite } from '../src/moteur/argent';
// le moteur de LECTURE de Pointage, écrit séparément : il doit relire ce que nous écrivons
import { sommeEnLettres } from '../../factures/src/moteur/lettres';

describe('formatDh', () => {
  it('sépare les milliers et met la virgule', () => {
    expect(formatDh(123450)).toBe('1 234,50');
    expect(formatDh(5)).toBe('0,05');
    expect(formatDh(100000000)).toBe('1 000 000,00');
  });
});

describe('enLettres', () => {
  it('cas fixés par la conception', () => {
    expect(enLettres(690000)).toBe('six mille neuf cents dirhams');
    expect(enLettres(297120)).toBe('deux mille neuf cent soixante et onze dirhams et vingt centimes');
    expect(enLettres(8000)).toBe('quatre-vingts dirhams');
    expect(enLettres(8100)).toBe('quatre-vingt-un dirhams');
    expect(enLettres(100)).toBe('un dirham');
    expect(enLettres(100000000)).toBe('un million de dirhams');
  });
  it('autres pièges de l\'orthographe', () => {
    expect(enLettres(7100)).toBe('soixante et onze dirhams');
    expect(enLettres(9100)).toBe('quatre-vingt-onze dirhams');
    expect(enLettres(20000)).toBe('deux cents dirhams');
    expect(enLettres(20100)).toBe('deux cent un dirhams');
    expect(enLettres(100000)).toBe('mille dirhams');
    expect(enLettres(200000)).toBe('deux mille dirhams');
    expect(enLettres(8000000)).toBe('quatre-vingt mille dirhams');
    expect(enLettres(250000000)).toBe('deux millions cinq cent mille dirhams');
    expect(enLettres(80)).toBe('zéro dirham et quatre-vingts centimes');
    // « et » pour 21, 31, 41, 51, 61 (manquait : survivante de la campagne de mutations du 30/11)
    expect(enLettres(2100)).toBe('vingt et un dirhams');
    expect(enLettres(6100)).toBe('soixante et un dirhams');
    expect(enLettres(4100000)).toBe('quarante et un mille dirhams');
  });
});

describe('aller-retour avec le moteur de Pointage', () => {
  // graine fixe : les mêmes 2 000 montants à chaque exécution
  let graine = 20261130;
  const hasard = () => ((graine = (graine * 1103515245 + 12345) % 2147483648) / 2147483648);
  // 1 000 000 DH tout rond (« un million DE dirhams ») est exclu : limite connue du lecteur de Pointage, qui ne lit pas « de »
  const fixes = [80, 100, 7100, 8000, 8100, 9100, 10000, 20000, 100000, 100100, 100000100, 250000000];
  const tires = Array.from({ length: 2000 }, () => 1 + Math.floor(hasard() * 99_999_999));
  it.each([...fixes, ...tires].map((c) => [c]))('%i centimes', (c) => {
    const relu = sommeEnLettres('Arrêté le présent devis à la somme de : ' + enLettres(c));
    expect(relu?.centimes).toBe(c);
  });
});

describe('saisie', () => {
  it('quantités en centièmes', () => {
    expect(lireQuantite('24,5')).toBe(2450);
    expect(lireQuantite('24.5')).toBe(2450);
    expect(lireQuantite('24')).toBe(2400);
    expect(lireQuantite(' 0,33 ')).toBe(33);
    expect(lireQuantite('24,555')).toBeNull();
    expect(lireQuantite('abc')).toBeNull();
    expect(lireQuantite('-3')).toBeNull();
    expect(lireQuantite('')).toBeNull();
  });
  it('prix en centimes', () => {
    expect(lirePrix('120')).toBe(12000);
    expect(lirePrix('1 234,50')).toBe(123450);
    expect(lirePrix('18.5')).toBe(1850);
    expect(lirePrix('1,005')).toBeNull();
    expect(lirePrix('x')).toBeNull();
  });
});
