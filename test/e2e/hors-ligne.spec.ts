import { expect, test } from '@playwright/test';

test('installée puis hors connexion : tout fonctionne, et aucune requête ne quitte le site', async ({ page, context, baseURL }) => {
  const ailleurs: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith(baseURL!) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) ailleurs.push(r.url()); });
  await page.addInitScript(() => { window.open = (() => ({}) as Window) as typeof window.open; });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Devis', level: 1 })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));         // le service worker a tout mis de côté

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Devis', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Nouveau devis' }).click();
  await page.getByRole('button', { name: 'Choisir le client' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /M\. Karim Tazi/ }).click();
  await page.getByRole('button', { name: 'Ajouter un poste' }).click();
  await page.getByRole('button', { name: /Peinture des murs/ }).click();
  await page.getByLabel('Longueur (m)').fill('6');
  await page.getByLabel('Largeur (m)').fill('2,80');
  await page.getByRole('button', { name: 'Ajouter au devis' }).click();
  await expect(page.locator('.total-ttc dd')).toHaveText('907,20 DH');                // 16,80 m² × 45 = 756 + 20 %

  const pdf = await page.evaluate(async () => {                                      // le PDF se fabrique sans réseau
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent?.includes('Voir le PDF'))!;
    const avant = URL.createObjectURL;
    let taille = 0;
    URL.createObjectURL = (o: Blob | MediaSource) => { taille = (o as Blob).size; return avant(o); };
    b.click();
    await new Promise((r) => setTimeout(r, 1500));
    return taille;
  });
  expect(pdf).toBeGreaterThan(1000);
  expect(ailleurs).toEqual([]);
});
