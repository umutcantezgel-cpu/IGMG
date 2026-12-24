import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Der Kopf kommt beim Hochrollen von überall wieder (`kopf/Kopfband.tsx`, ADR 0055 „Flüssig“ Nr. 42): am Telefon mit dem Finger, am
 * Rechner mit dem Rad. Was sonst oben haftet, rückt darunter.
 */
async function rolle(page: Page, weg: number, mitFinger: boolean) {
  const schritte = Math.ceil(Math.abs(weg) / 60);
  if (!mitFinger) {
    await page.mouse.move(700, 500);
    for (let i = 0; i < schritte; i++) {
      await page.mouse.wheel(0, weg / schritte);
      await page.waitForTimeout(20);
    }
    return;
  }
  const cdp = await page.context().newCDPSession(page);
  const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: 195, y }] });
  for (let rest = Math.abs(weg); rest > 0; rest -= 480) {
    const von = weg > 0 ? 700 : 180;
    const strecke = Math.sign(weg) * Math.min(rest, 480);
    await finger('touchStart', von);
    for (let i = 1; i <= 12; i++) {
      await finger('touchMove', von - (strecke * i) / 12);
      await page.waitForTimeout(16);
    }
    await finger('touchEnd');
  }
  await cdp.detach();
}

const oberkante = (ort: Locator) => ort.evaluate((e) => Math.round(e.getBoundingClientRect().top));

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

test('Der Kopf kommt beim Hochrollen wieder und macht beim Hinunterrollen Platz', async ({ page, hasTouch }) => {
  await page.goto('/ueber-uns', { waitUntil: 'networkidle' });
  const kopf = page.locator('body > header');
  await expect(kopf).toBeInViewport();
  await rolle(page, 1400, hasTouch);
  await expect(kopf).not.toBeInViewport();

  await rolle(page, -180, hasTouch);
  await expect.poll(() => oberkante(kopf)).toBe(0);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(600);
  // Er ist nicht nur zu sehen, sondern auch zu bedienen
  await page.locator('[popovertarget="suchfenster"]').filter({ visible: true }).first().click();
  await expect(page.locator('#suchfenster')).toBeVisible();
  await page.keyboard.press('Escape');

  await rolle(page, 240, hasTouch);
  await expect(kopf).not.toBeInViewport();
});

test('Haftende Leisten rücken unter den Kopf', async ({ page, hasTouch }) => {
  await page.goto('/quran/36', { waitUntil: 'networkidle' });
  const kopf = page.locator('body > header');
  const leiste = page.locator('.leser-leiste');
  await rolle(page, 1400, hasTouch);
  await expect(kopf).not.toBeInViewport();
  await expect.poll(() => oberkante(leiste)).toBe(0);

  await rolle(page, -180, hasTouch);
  await expect.poll(() => oberkante(kopf)).toBe(0);
  const hoehe = await kopf.evaluate((e) => Math.round(e.getBoundingClientRect().height));
  await expect.poll(() => oberkante(leiste)).toBe(hoehe);

  await rolle(page, 240, hasTouch);
  await expect.poll(() => oberkante(leiste)).toBe(0);
});

test('Die Zählleiste des Bücherregals haftet und rückt unter den Kopf', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'Die Leiste gibt es nur am Telefon');
  await page.goto('/hadith/bukhari', { waitUntil: 'networkidle' });
  const kopf = page.locator('body > header');
  const leiste = page.locator('ol.wischreihe.haftet-0');
  await rolle(page, 2400, hasTouch);
  await expect(kopf).not.toBeInViewport();
  await expect.poll(() => oberkante(leiste)).toBe(0);
  await rolle(page, -180, hasTouch);
  await expect.poll(() => oberkante(leiste)).toBe(65);
});

test('Ein offenes Menü bleibt bei seinem Knopf', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Am Telefon öffnet das Menü über der Seite');
  await page.goto('/ueber-uns', { waitUntil: 'networkidle' });
  const knopf = page.locator('body > header [aria-controls="sprachwahl-liste"]');
  const liste = page.locator('#sprachwahl-liste');
  // Oben geöffnet rollt es mit dem Kopf weg
  await knopf.click();
  await rolle(page, 1400, hasTouch);
  await expect(liste).not.toBeInViewport();
  await page.keyboard.press('Escape');
  // Unterwegs geöffnet bleibt der Kopf stehen, bis es zu ist
  await rolle(page, -180, hasTouch);
  await expect.poll(() => oberkante(page.locator('body > header'))).toBe(0);
  await knopf.click();
  await rolle(page, 240, hasTouch);
  await expect(liste).toBeInViewport();
  await expect.poll(() => oberkante(page.locator('body > header'))).toBe(0);
});

test('Der Kopf verdeckt weder ein Sprungziel noch den Fokus', async ({ page, hasTouch }) => {
  await page.goto('/datenschutz', { waitUntil: 'networkidle' });
  const kopf = page.locator('body > header');
  await rolle(page, 1400, hasTouch);
  await rolle(page, -180, hasTouch);
  await expect.poll(() => oberkante(kopf)).toBe(0);
  // Der Fokus geht mit der Tastatur in den Inhalt
  await page.keyboard.press('Tab');
  await page.evaluate(() => document.querySelector<HTMLElement>('main a[href]')!.focus());
  await expect(kopf).not.toBeInViewport();
});
