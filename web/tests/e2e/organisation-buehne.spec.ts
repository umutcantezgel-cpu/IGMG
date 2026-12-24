import { expect, type Page, test } from '@playwright/test';
import organisationen from '../../messages/bereiche/organisationen.json';

/**
 * Bühne der Organisationen (ADR 0055, `handwerk/Werkbuehne.tsx`): Das Werkstück liegt vor dem Programm und geht beim Rollen auf. Nie
 * verdeckt es Text, den jemand lesen will: nach dem Sprung auf den Anker, mit der Tastatur und bei reduzierter Bewegung ist es offen.
 */
const SEITEN = { at: 'ana-teskilati', kt: 'kadin-teskilati', gt: 'genclik-teskilati', kgt: 'kadin-genclik-teskilati' } as const;

/** Wie weit das Stück offen ist: 1 heißt offen, auch ohne laufende Bewegung */
const offen = (page: Page) =>
  page
    .locator('.werkbuehne-stueck')
    .evaluate((e) => Math.min(1, ...e.getAnimations({ subtree: true }).map((a) => Number(a.effect?.getComputedTiming().progress ?? 1))));
/** Oberkante der Bühne auf diesen Teil der Fensterhöhe rollen */
const rolle = (page: Page, anteil: number) =>
  page.locator('.werkbuehne').evaluate((e, a) => {
    scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * a, behavior: 'instant' });
  }, anteil);

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('igmg-konzepthinweis-gesehen', '1')));

for (const [kuerzel, seite] of Object.entries(SEITEN))
  test(`${seite}: Das Werkstück geht beim Rollen auf und verdeckt nach einem Sprung nichts`, async ({ page }) => {
    await page.goto(`/organisationen/${seite}`);
    await rolle(page, 0.85);
    await expect.poll(() => offen(page)).toBe(0);
    await rolle(page, 0.5);
    await expect.poll(() => offen(page)).toBeGreaterThan(0);
    // Tastatur: Sobald etwas auf der Bühne den Fokus hat, steht sie ganz offen
    await page.locator('.werkbuehne a').first().focus();
    await expect.poll(() => offen(page)).toBe(1);

    await page.goto(`/organisationen/${seite}#${kuerzel}-termine`);
    await expect(page.locator(`#${kuerzel}-termine`)).toBeInViewport({ ratio: 1 });
    await expect.poll(() => offen(page)).toBe(1);
    await expect(page.locator('.werkbuehne')).toHaveAttribute('aria-labelledby', `${kuerzel}-termine`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

test('Kilim: Der Baum trägt unterwegs Gewebe, nicht erst am Ende', async ({ page }) => {
  await page.goto(`/organisationen/${SEITEN.gt}`);
  await rolle(page, 0.5);
  await expect.poll(() => offen(page)).toBeGreaterThan(0);
  const [baum, garn] = await page
    .locator('.buehnen-wickel')
    .evaluate((e) => [e, e.firstElementChild!].map((x) => x.getBoundingClientRect()).map((r) => ({ oben: r.top, unten: r.bottom })));
  expect(garn!.oben).toBeLessThanOrEqual(baum!.oben + 1);
  expect(garn!.unten).toBeGreaterThanOrEqual(baum!.unten - 1);
});

test('Reduzierte Bewegung: offen von Anfang an', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/organisationen/${SEITEN.at}`);
  await rolle(page, 0.85);
  expect(await offen(page)).toBe(1);
});

test('Ein Ende: Kontakt steht auf der Bühne, die vier Tore schließen die Seite, „Weiter mit“ entfällt', async ({ page }) => {
  const t = organisationen.de.organisation;
  await page.goto(`/organisationen/${SEITEN.kgt}`);
  const buehne = page.getByRole('region', { name: t.events.title, exact: true });
  await expect(buehne.getByRole('heading', { name: t.contact.hours })).toBeVisible();
  await expect(buehne.getByRole('link', { name: t.contact.seite })).toHaveAttribute('href', '/kontakt');
  await expect(page.getByRole('region', { name: t.orgs.title, exact: true }).getByRole('link')).toHaveCount(3);
  await expect(page.locator('[data-weiter]')).toHaveCount(0);
});
