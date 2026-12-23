import { expect, test, type Page } from '@playwright/test';

/**
 * Große Schrift (Welle 20, D1; WCAG 1.4.4 und 1.4.10): Bei 390 px und 200 % Schrift läuft keine Seite quer, der Menüknopf ist im
 * Bild, und kein Text endet am Rand oder hinter einer Kante. Die Schrift stellt der Browser selbst groß (Vorgabeschrift), nur so
 * rechnen auch die Breitenabfragen in rem mit. Auf Türkisch, dort sind die Wörter am längsten.
 */
test.use({
  launchOptions: [
    async ({ launchOptions }, use) => {
      await use({ ...launchOptions, args: [...(launchOptions.args ?? []), '--blink-settings=defaultFontSize=32'] });
    },
    { scope: 'worker' },
  ],
});

const SEITEN = [
  '/tr',
  '/tr/gebetszeiten',
  '/tr/kuran',
  '/tr/kuran/1',
  '/tr/takvim',
  '/tr/tesbih',
  '/tr/etkinlikler',
  '/tr/iletisim',
  '/tr/bagis',
  '/tr/egitim/kuran-kurslari',
  '/tr/egitim/on-kayit',
  '/tr/arama',
  '/tr/offline',
];

/**
 * Sichtbare Texte, die rechts aus dem Bild laufen oder von einem Rahmen abgeschnitten sind; was seitlich rollt, zählt nicht, auch
 * nicht der Flur der Korankurse (die Nachbartür kommt mit dem Alter oder der Tastatur herein)
 */
function abgeschnitten(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const funde: string[] = [];
    const lauf = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (lauf.nextNode()) {
      const text = lauf.currentNode.textContent?.trim();
      const el = lauf.currentNode.parentElement;
      if (!text || !el?.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      if (el.closest('[aria-hidden="true"], .sr-only, .klassenflur-gang, script, style, svg, dialog')) continue;
      const strecke = document.createRange();
      strecke.selectNodeContents(lauf.currentNode);
      const r = strecke.getBoundingClientRect();
      if (!r.width) continue;
      let zuBreit = r.right > window.innerWidth + 1;
      for (let a: HTMLElement | null = el; a && a !== document.body; a = a.parentElement) {
        const stil = getComputedStyle(a);
        const k = a.getBoundingClientRect();
        // Nur für Hilfstechnik (sr-only) oder in einer Fläche, die man seitlich rollt
        if (k.width <= 1 || (/auto|scroll/.test(stil.overflowX) && a.scrollWidth > a.clientWidth + 1)) {
          zuBreit = false;
          break;
        }
        if (/hidden|clip/.test(stil.overflowX) && r.right > k.right + 2) zuBreit = true;
      }
      if (zuBreit) funde.push(`${text.slice(0, 40)} (${Math.round(r.left)}–${Math.round(r.right)})`);
    }
    return funde;
  });
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'telefon', 'Fassung für das Telefon');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

for (const pfad of SEITEN) {
  test(`200 % Schrift: ${pfad}`, async ({ page }) => {
    await page.goto(pfad);
    const menue = page.locator('#menue-knopf');
    await expect(menue).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), 'Seite läuft quer').toBeLessThanOrEqual(390);
    expect(await abgeschnitten(page)).toEqual([]);
  });
}

test('200 % Schrift: drei Fächer in der Daumenleiste, der Tag bleibt in der Monatstabelle stehen', async ({ page }) => {
  await page.goto('/tr/gebetszeiten');
  await expect(page.locator('.daumenfaecher > li:visible')).toHaveCount(3);
  await page.locator('#gz-tab-monat').click();
  const rolle = page.locator('.monatsrolle').first();
  const tag = rolle.locator('tbody th').first();
  const vorher = (await tag.boundingBox())!.x;
  await rolle.evaluate((el) => el.scrollBy({ left: 400, behavior: 'instant' }));
  expect(await rolle.evaluate((el) => el.scrollLeft)).toBeGreaterThan(50);
  expect((await tag.boundingBox())!.x).toBeCloseTo(vorher, 0);
});
