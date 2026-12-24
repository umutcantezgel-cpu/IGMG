import { expect, test } from '@playwright/test';
import korankurse from '../../messages/bereiche/korankurse.json';
import todesfall from '../../messages/bereiche/todesfall.json';

/**
 * Wege ohne JavaScript (Welle 20): Von der Übersicht „Islamisches Wissen“ ist es ein Klick zum Thema, und das Thema steht da
 * (nicht als `<div hidden>`, das erst ein Skript aufdeckt); von jeder Klassentür der Korankurse geht es zur Voranmeldung.
 */
test.use({ javaScriptEnabled: false });

test('Islamisches Wissen: weitere Themen klappen auf, Themenseite und ihre Wege führen weiter', async ({ page }) => {
  await page.goto('/islamisches-wissen');
  await page.locator('.themenwand-spaeter > summary').click();
  await page.locator('.themenwand-spaeter a[href$="/mosque"]').click();
  await expect(page).toHaveURL(/\/islamisches-wissen\/mosque$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.locator('.themenwege').getByRole('link').first().click();
  await expect(page).toHaveURL(/\/moschee-entdecken$/);
});

test('Korankurse: alle drei Klassentüren stehen offen, jeder Verweis ist zu greifen', async ({ page }) => {
  await page.goto('/bildung/korankurse');
  const wege = page.locator('.klassentuer').getByRole('link');
  await expect(page.getByRole('heading', { name: korankurse.de.korankurse.alter.frage })).toBeVisible();
  await expect(wege).toHaveCount(3);
  // `trial` prüft wie ein Klick, ob etwas darüberliegt, und bleibt auf der Seite
  for (const weg of await wege.all()) await weg.click({ trial: true });
});

for (const [liste, pfad] of [
  ['/veranstaltungen', 'veranstaltungen'],
  ['/nachrichten', 'nachrichten'],
  ['/organisationen', 'organisationen'],
  ['/elifbe', 'elifbe/lektion'],
] as const)
  test(`${liste}: die Einzelseite steht auch ohne JavaScript da`, async ({ page }) => {
    await page.goto(liste);
    const ziel = await page.locator(`main a[href^="/${pfad}/"]`).first().getAttribute('href');
    await page.goto(ziel!);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('[hidden][id^="S:"]')).toHaveCount(0);
  });

test('Todesfall: Anrufweg zuerst, alle drei Blätter gehen auf, für Suchmaschinen gesperrt bis zur Freigabe', async ({ page }) => {
  const texte = todesfall.de.todesfall;
  await page.goto('/todesfall');
  await expect(page.getByRole('heading', { level: 1, name: texte.titel })).toBeInViewport();
  await expect(page.locator('a[href^="mailto:"][href*="subject="], .trauer-weg[href^="tel:"]').first()).toBeInViewport();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
  await expect(page.locator('main')).not.toContainText('[');
  for (const [blatt, punkt] of [
    ['tage', texte.blaetter.tage.frist.titel],
    ['spaeter', texte.blaetter.spaeter.bescheid.titel],
  ] as const) {
    await expect(page.getByRole('heading', { name: punkt })).toBeHidden();
    await page.locator('summary', { hasText: texte.blaetter[blatt].titel }).click();
    await expect(page.getByRole('heading', { name: punkt })).toBeVisible();
  }
});
