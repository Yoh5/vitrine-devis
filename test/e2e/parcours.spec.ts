import { expect, test, type Page } from '@playwright/test';

/** Force le repli (téléchargement + wa.me) et garde les adresses ouvertes, pour les vérifier. */
async function preparer(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
    (window as unknown as { ouvertes: string[] }).ouvertes = [];
    window.open = ((url: string) => { (window as unknown as { ouvertes: string[] }).ouvertes.push(String(url)); return {} as Window; }) as typeof window.open;
  });
}
const ouvertes = (page: Page) => page.evaluate(() => (window as unknown as { ouvertes: string[] }).ouvertes);

test('du lancement au devis signé et envoyé, en moins de 15 gestes', async ({ page }) => {
  await preparer(page);
  await page.goto('/');
  let gestes = 0;
  const geste = async (p: Promise<unknown>) => { gestes++; await p; };

  await expect(page.getByRole('heading', { name: /À relancer/ })).toBeVisible();
  await expect(page.locator('main')).not.toHaveAttribute('aria-live');   // sinon tout l'écran est relu à chaque enregistrement
  await geste(page.getByRole('button', { name: 'Nouveau devis' }).click());
  const numero = (await page.locator('.titre-devis').textContent())!.trim();
  expect(numero).toMatch(/^DV-\d{4}-0006$/);

  await geste(page.getByRole('button', { name: 'Choisir le client' }).click());
  await geste(page.getByRole('dialog').getByRole('button', { name: /Mme Fatima Alaoui/ }).click());

  await geste(page.getByRole('button', { name: 'Ajouter un poste' }).click());
  await geste(page.getByRole('searchbox').fill('carrelage au sol'));
  await geste(page.getByRole('button', { name: /Pose de carrelage au sol/ }).click());
  await geste(page.getByLabel('Longueur (m)').fill('4,50'));
  await geste(page.getByLabel('Largeur (m)').fill('5,40'));
  await expect(page.getByRole('img', { name: /24,30 mètres carrés/ })).toBeVisible();   // la pièce dessinée à l'échelle
  await geste(page.getByRole('button', { name: 'Ajouter au devis' }).click());
  await expect(page.locator('.total-ttc dd')).toHaveText('3 499,20 DH');                // 24,30 × 120 = 2 916 HT + 20 %

  await geste(page.getByRole('button', { name: /Faire signer/ }).click());
  const toile = page.locator('canvas.toile');
  await page.getByRole('dialog').evaluate((d) => Promise.all(d.getAnimations().map((a) => a.finished)));   // feuille en place
  const b = (await toile.boundingBox())!;
  await page.mouse.move(b.x + 30, b.y + 120);
  await page.mouse.down();
  for (let i = 0; i <= 40; i++) await page.mouse.move(b.x + 30 + i * 6, b.y + 120 + Math.sin(i / 3) * 25);
  await page.mouse.up();
  gestes++;
  await geste(page.getByRole('button', { name: 'Valider la signature' }).click());
  await expect(page.locator('.cachet')).toHaveText('Accepté');
  await expect(page.locator('.barre-etat')).toContainText('accepté');

  const telechargement = page.waitForEvent('download');
  await geste(page.getByRole('button', { name: /Envoyer par WhatsApp/ }).click());
  expect((await telechargement).suggestedFilename()).toBe(`Devis ${numero}.pdf`);
  const url = (await ouvertes(page)).at(-1)!;
  expect(url).toMatch(/^https:\/\/wa\.me\/212612345678\?text=/);
  expect(decodeURIComponent(url)).toContain('3 499,20 DH TTC');

  expect(gestes).toBeLessThan(15);
});

test('relancer depuis l\'accueil : WhatsApp s\'ouvre avec le message, la rangée disparaît', async ({ page }) => {
  await preparer(page);
  await page.goto('/');
  const rangees = page.locator('.rangee-relance');
  await expect(rangees).toHaveCount(2);
  await page.getByRole('button', { name: 'Relancer Mme Fatima Alaoui par WhatsApp' }).click();
  await expect(rangees).toHaveCount(1);
  const url = decodeURIComponent((await ouvertes(page)).at(-1)!);
  expect(url).toContain('wa.me/212612345678');
  expect(url).toContain('je reviens vers vous');
});

test('une quantité mal tapée est signalée, jamais arrondie en silence', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /M\. Youssef Bennani.*brouillon/ }).click();
  await page.getByRole('button', { name: 'Ajouter un poste' }).click();
  await page.getByRole('button', { name: /Pose de faïence murale/ }).click();
  await page.getByLabel('Longueur (m)').fill('4,555');
  await expect(page.getByRole('alert')).toContainText('deux chiffres après la virgule');
  await expect(page.getByRole('button', { name: 'Ajouter au devis' })).toBeDisabled();
});

test('toucher une zone vide DANS une feuille ne la ferme pas ; toucher le fond la ferme', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /M\. Youssef Bennani.*brouillon/ }).click();
  await page.getByRole('button', { name: 'Ajouter un poste' }).click();
  const feuille = page.getByRole('dialog');
  await feuille.evaluate((d) => Promise.all(d.getAnimations().map((a) => a.finished)));
  const r = (await feuille.boundingBox())!;
  await page.mouse.click(r.x + 4, r.y + r.height - 6);          // marge intérieure, en bas à gauche
  await page.waitForTimeout(500);                               // plus long que l'animation de sortie (180 ms)
  await expect(feuille).toBeVisible();
  await page.mouse.click(r.x + r.width / 2, Math.max(2, r.y - 20)); // le fond, au-dessus de la feuille
  await expect(feuille).toHaveCount(0);
});

test('badge de l\'hébergeur présent : la barre du bas remonte au-dessus de lui', async ({ page }) => {
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('script'); s.setAttribute('data-nf-variant', 'badge'); document.body.append(s);
  }));
  await page.goto('/');
  const bas = await page.locator('.barre-bas').evaluate((e) => parseFloat(getComputedStyle(e).paddingBottom));
  expect(bas).toBeGreaterThanOrEqual(64);
});
