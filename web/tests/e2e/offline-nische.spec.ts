import { expect, type Page, test } from '@playwright/test';
import fehlerseiten from '../../messages/bereiche/fehlerseiten.json';

/**
 * Die Moschee in der Tasche (Welle 20, D3): Nach dem ersten Besuch steht ohne Netz unter jeder Adresse die Nische mit dem nächsten
 * Gebet, Tesbih und Kalender gehen auf, und kommt das Netz zurück, öffnet sich die gewünschte Seite ohne Tipp. Nur im
 * Produktionsbetrieb (Service Worker).
 */
const SPRACHEN = [
  { s: 'de', start: '/', ziel: '/veranstaltungen', wege: ['/gebetszeiten', '/tesbih', '/kalender'] },
  { s: 'tr', start: '/tr', ziel: '/tr/etkinlikler', wege: ['/tr/namaz-vakitleri', '/tr/tesbih', '/tr/takvim'] },
  { s: 'en', start: '/en', ziel: '/en/events', wege: ['/en/prayer-times', '/en/tesbih', '/en/calendar'] },
] as const;

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'telefon', 'einmal je Lauf genügt');
  await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

const offlineSeite = async (page: Page, ziel: string) => {
  // Playwright wendet „offline“ nicht auf einen neu gestarteten Service Worker an – vor jedem Aufruf erneut setzen
  await page.context().setOffline(false);
  await page.context().setOffline(true);
  await page.goto(ziel, { waitUntil: 'commit' });
  await expect(page.locator('.offline-ziffern')).toHaveText(/^\d\d:\d\d$/);
};

for (const { s, start, ziel, wege } of SPRACHEN) {
  test(`${s}: Nische mit Uhrzeit, Menü, Tesbih und Kalender ohne Netz; mit Netz öffnet sich die Seite`, async ({ page, context }) => {
    test.setTimeout(120_000);
    const t = fehlerseiten[s].fehlerseiten.offline;
    await page.goto(start);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

    for (let i = 0; i < 10; i += 1) await offlineSeite(page, ziel);
    await expect(page).toHaveURL(ziel);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.h2);
    // Nur was wirklich da ist: keine gespeicherte Sure, also nur die drei Wege
    await expect(page.locator('.offline-weg')).toHaveCount(3);
    expect(await page.locator('.offline-weg').evaluateAll((l) => l.map((a) => a.getAttribute('href')))).toEqual([...wege]);
    await page.locator('#menue-knopf').click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.keyboard.press('Escape');

    for (const weg of wege) {
      await page.locator(`.offline-weg[href="${weg}"]`).click();
      await expect(page).toHaveURL(weg);
      await expect(page.locator('.offline-raum')).toHaveCount(0);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      // Die Uhrzeit rechnet der Browser: Sie steht nur da, wenn auch die Programmteile dieser Seite im Vorrat liegen
      if (weg === wege[0])
        await expect(page.locator('section[aria-labelledby="gz-naechstes"] .breite-nach-muster')).toHaveText(/^\d\d:\d\d$/);
      await offlineSeite(page, ziel);
    }

    await context.setOffline(false);
    await expect(page.locator('.offline-raum')).toHaveCount(0, { timeout: 30_000 });
    await expect(page).toHaveURL(ziel);
  });
}
