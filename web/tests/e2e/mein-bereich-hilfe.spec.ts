import { AxeBuilder } from '@axe-core/playwright';
import { expect as basisExpect, test, type Locator, type Page } from '@playwright/test';
import { istVorfuehrung, testzugang } from './hilfen/vorfuehrung';

/** Gegen den Entwicklungsserver kompiliert jede Seite beim ersten Aufruf noch */
const expect = basisExpect.configure({ timeout: 20_000 });

/**
 * Handbuch in „Mein Bereich“ (Welle 29): Jedes Konto sieht nur seine Bände, das Blatt „So geht das“ zeigt das Kapitel zur Seite und
 * blättert beim Seitenwechsel mit. Am Telefon bleiben die Leiste unten und der Speicherknopf frei. Braucht die Testzugänge.
 */
test.beforeEach(async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
  test.skip(!(await istVorfuehrung(page)), 'nur in der Vorführung mit Testzugängen');
});

const band = (page: Page) => page.locator('[data-hilfeband]').filter({ visible: true });
const blatt = (page: Page) => page.getByRole('complementary', { name: 'So geht das' });
/** Liegt auf der Mitte des Elements nichts anderes? */
const frei = (wo: Locator) =>
  wo.evaluate((e) => {
    const r = e.getBoundingClientRect();
    // Das Zeichen des Entwicklungsservers zählt nicht
    const oben = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find((x) => x.localName !== 'nextjs-portal');
    return oben !== undefined && (e.contains(oben) || oben.contains(e));
  });

test('Eltern: Blatt zur Seite, Regal, eigene Bände', async ({ page }) => {
  await testzugang(page, 'eltern');
  await page.goto('/mein-bereich');
  await band(page).click();
  await expect(blatt(page).getByRole('heading', { name: 'Mein Kind kann heute nicht kommen' })).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);

  // Beim Seitenwechsel bleibt es offen und blättert weiter. Am Telefon geht das über die Leiste, die frei bleibt
  await page.locator('a[href="/mein-bereich/kinder"]').filter({ visible: true }).first().click();
  await expect(page).toHaveURL(/\/mein-bereich\/kinder$/);
  await expect(blatt(page).getByRole('heading', { name: 'Wie läuft es im Unterricht?' })).toBeVisible();
  await expect(blatt(page).locator('[aria-busy]')).toHaveAttribute('aria-busy', 'false');
  // Verweise unter dem Kapitel blättern im Blatt, die Seite bleibt
  await blatt(page).locator('.hb-mehr li a').first().click();
  await expect(blatt(page).getByRole('button', { name: 'Zurück zu dieser Seite' })).toBeVisible();
  await expect(page).toHaveURL(/\/mein-bereich\/kinder$/);
  await blatt(page).getByRole('button', { name: 'Hilfe schließen' }).click();
  await expect(blatt(page)).toBeHidden();

  await page.goto('/mein-bereich/hilfe');
  await expect(page.locator('.hb-buch')).toHaveCount(2);
  // Darüber steht das Kapitel zur letzten Seite; es kommt erst mit dem Skript und rückt das Regal nach unten
  await expect(page.getByRole('link', { name: 'Wie läuft es im Unterricht?' })).toBeVisible();
  await page.locator('.hb-buch', { hasText: 'Handbuch für Eltern' }).click();
  await expect(page).toHaveURL(/\/mein-bereich\/hilfe\/eltern$/);

  // Fremde Bände gibt es für dieses Konto nicht, weder als Seite noch als Blatt
  expect((await page.goto('/mein-bereich/hilfe/lehrkraefte'))!.status()).toBe(404);
  expect((await page.request.get('/api/mein/hilfe/blatt?band=lehrkraefte&kapitel=anwesenheit')).status()).toBe(404);
  expect((await page.request.get('/api/mein/hilfe/blatt?band=eltern&kapitel=heft-ansehen')).status()).toBe(200);
});

test('Lehrkraft: Das Blatt verdeckt weder Leiste noch Speicherknopf', async ({ page }) => {
  await testzugang(page, 'lehrkraft');
  await page.goto('/mein-bereich/unterricht');
  const anwesenheit = page.locator('a[href*="/anwesenheit/"]').first();
  await page.goto((await anwesenheit.getAttribute('href'))!);
  await band(page).click();
  await expect(blatt(page).getByRole('heading', { name: 'Wer ist heute da?' })).toBeVisible();
  // Das Blatt fährt herein
  await expect.poll(() => frei(page.getByRole('button', { name: 'Anwesenheit speichern' }))).toBe(true);
  const leiste = page.locator('.meine-leiste');
  if (await leiste.isVisible()) for (const l of await leiste.getByRole('link').all()) expect(await frei(l)).toBe(true);
});

test('Kinder: ein Band, gleich aufgeschlagen, nichts Fremdes', async ({ page }) => {
  await testzugang(page, 'kind');
  await page.goto('/mein-bereich');
  await page.getByRole('link', { name: 'Wie geht das?' }).filter({ visible: true }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Die Lern-App: Sprachen lernen' })).toBeVisible();
  await expect(page.locator('.hb-buch')).toHaveCount(0);
  expect((await page.goto('/mein-bereich/hilfe/eltern'))!.status()).toBe(404);
});

test('ohne Sitzung kein Kapitel', async ({ request }) => {
  for (const pfad of ['blatt?band=eltern&kapitel=kinder', 'verzeichnis'])
    expect((await request.get(`/api/mein/hilfe/${pfad}`)).status(), pfad).toBe(401);
});
