import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { ouvrir } from '../src/donnees/base';
import { aRelancer } from '../src/moteur/suivi';

beforeEach(() => {
  // une base neuve pour chaque test
  globalThis.indexedDB = new IDBFactory();
});

describe('premier lancement', () => {
  it('charge l\'exemple : ~25 postes sur 4 métiers, 4 clients, 5 devis dont 2 à relancer aujourd\'hui', async () => {
    const b = await ouvrir();
    const postes = await b.postes();
    expect(postes.length).toBeGreaterThanOrEqual(24);
    expect(new Set(postes.map((p) => p.metier)).size).toBe(4);
    const devis = await b.devis();
    expect(devis).toHaveLength(5);
    expect(new Set(devis.map((d) => d.client.nom)).size).toBe(4);
    expect(devis.filter((d) => aRelancer(d, new Date())).length).toBe(2);
    expect((await b.artisan()).raison).toMatch(/démonstration/i);
  });
  it('un second ouvrir() ne recharge pas l\'exemple par-dessus', async () => {
    const b = await ouvrir();
    await b.enregistrerPoste({ id: 'x', metier: 'Peinture', libelle: 'Test', unite: 'm²', prix: 100, fournitures: false });
    const b2 = await ouvrir();
    expect((await b2.postes()).some((p) => p.id === 'x')).toBe(true);
  });
});

describe('numérotation', () => {
  it('continue après les devis d\'exemple, sans trou', async () => {
    const b = await ouvrir();
    const annee = new Date().getFullYear();
    expect(await b.nouveauNumero(annee)).toBe(`DV-${annee}-0006`);
    expect(await b.nouveauNumero(annee)).toBe(`DV-${annee}-0007`);
  });
  it('après remettreDemo(), le compteur ne redescend jamais', async () => {
    const b = await ouvrir();
    const annee = new Date().getFullYear();
    const avant = await b.nouveauNumero(annee);
    await b.remettreDemo();
    const apres = await b.nouveauNumero(annee);
    expect(Number(apres.slice(-4))).toBeGreaterThan(Number(avant.slice(-4)));
    const numeros = (await b.devis()).map((d) => d.numero);
    expect(numeros).not.toContain(avant);
    expect(new Set(numeros).size).toBe(numeros.length);
  });
});

describe('aller-retour', () => {
  it('un devis relu est identique à l\'écrit, signature comprise', async () => {
    const b = await ouvrir();
    const d = { ...(await b.devis())[0], numero: 'DV-2026-0999', signature: { nom: 'X', le: '2026-12-01T10:00:00Z', png: new Uint8Array([1, 2, 3]) } };
    await b.enregistrerDevis(d);
    const relu = (await b.devis()).find((x) => x.numero === 'DV-2026-0999');
    expect(relu).toEqual(d);
    expect(relu?.signature?.png).toBeInstanceOf(Uint8Array);
  });
  it('supprimer un poste', async () => {
    const b = await ouvrir();
    const p = (await b.postes())[0];
    await b.supprimerPoste(p.id);
    expect((await b.postes()).some((x) => x.id === p.id)).toBe(false);
  });
});
