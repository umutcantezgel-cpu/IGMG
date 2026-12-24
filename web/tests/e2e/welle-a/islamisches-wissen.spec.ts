import { expect, test } from '@playwright/test';
import wissen from '../../../messages/bereiche/wissen.json';

/**
 * E2E Welle A (Kennung A23b), Ablauf 4 und 8: Islamisches Wissen. Übersicht mit Nischen als Wegen zu
 * den Themen mit Text (Welle 20, 21), die übrigen Themen aufklappbar, der Artikel als offenes Buch und „Zum Lesen und Üben“ (Welle 25; Suche
 * und Reiter erst ab fünf Einträgen, `tests/unit/wissen-anzeige.test.tsx`), Artikel-Dialog mit Escape und Fokusrückgabe; Themenseite mit h1 als Themenname und aktuellem
 * Thema-Link mit aria-current. Alle drei Sprachen mit den lokalisierten Pfaden aus src/i18n/routing.ts. Texte aus
 * messages/bereiche/wissen.json. Die Themennamen kommen aus dem Seed (drizzle/seeds/bereiche/wissen.ts, Thema „mosque“).
 */

const SPRACHEN = [
  {
    kuerzel: 'de',
    lokal: 'de',
    uebersicht: '/islamisches-wissen',
    themenSeite: '/islamisches-wissen/mosque',
    themaName: 'Moschee',
    zahlwort: /^Elf weitere Themen entstehen$/,
    wege: ['/quran', '/hadith', '/elifbe', '/lern-app/de/islam', '/zehn-fragen'],
    texte: wissen.de.wissen,
  },
  {
    kuerzel: 'tr',
    lokal: 'tr',
    uebersicht: '/tr/islami-bilgiler',
    themenSeite: '/tr/islami-bilgiler/mosque',
    themaName: 'Cami',
    zahlwort: /^On bir konu daha hazırlanıyor$/,
    wege: ['/tr/kuran', '/tr/hadis', '/tr/elifba', '/lern-app/tr/islam', '/tr/on-soru'],
    texte: wissen.tr.wissen,
  },
  {
    kuerzel: 'en',
    lokal: 'en',
    uebersicht: '/en/islamic-knowledge',
    themenSeite: '/en/islamic-knowledge/mosque',
    themaName: 'Mosque',
    zahlwort: /^Eleven more topics are on their way$/,
    wege: ['/en/quran', '/en/hadith', '/en/arabic-alphabet', '/lern-app/de/islam', '/en/ten-questions'],
    texte: wissen.en.wissen,
  },
] as const;

/** Der Erstbesuch-Hinweis (Konzeptseite) ist vorab als gesehen markiert, damit er Tastatur und Klicks nicht verdeckt. */
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    try {
      window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1');
    } catch {
      // Kein Speicher verfügbar: der Hinweis bleibt sichtbar.
    }
  });
});

function normalisiere(text: string | null): string {
  return (text ?? '').replace(/\s+/g, ' ').trim();
}

for (const s of SPRACHEN) {
  const w = s.texte;

  test(`${s.kuerzel}: Wenige Einträge brauchen weder Suche noch Reiter; das Buch und die fünf Bretter führen weiter`, async ({ page }) => {
    await page.goto(s.uebersicht);
    const inhalt = page.locator('main');
    await expect(inhalt.locator('.aufschlag')).toHaveCount(1);
    await expect(inhalt.getByRole('searchbox')).toHaveCount(0);
    await expect(inhalt.getByRole('tab')).toHaveCount(0);
    const bretter = page.getByRole('region', { name: w.lesen.titel, exact: true }).getByRole('link');
    expect(await bretter.evaluateAll((a) => a.map((x) => x.getAttribute('href')))).toEqual(s.wege);
    await bretter.nth(2).click();
    await expect(page).toHaveURL(new RegExp(`${s.wege[2]}$`));
  });

  test(`${s.kuerzel}: Jede Nische führt zu einem Thema mit Text, die übrigen Themen klappen darunter auf`, async ({ page }) => {
    await page.goto(s.uebersicht);
    const nischen = page.getByRole('list', { name: w.themen.titel, exact: true }).getByRole('link');
    const spaeter = page.locator('.themenwand-spaeter').getByRole('link', { includeHidden: true });
    const adressen = (l: typeof nischen) => l.evaluateAll((a) => a.map((x) => x.getAttribute('href') ?? ''));
    const [mitText, ohneText] = [await adressen(nischen), await adressen(spaeter)];
    expect(mitText.length).toBeGreaterThan(0);
    expect(ohneText).toHaveLength(11);
    for (const href of [...mitText, ...ohneText]) expect(href).toMatch(new RegExp(`^${s.uebersicht}/[^/]+$`));
    // Kein Thema steht doppelt da
    expect(new Set([...mitText, ...ohneText]).size).toBe(mitText.length + ohneText.length);
    // Hinter jeder Nische steht ein Text (Erklärtext oder Artikel), kein Wegweiser für leere Themen
    for (const href of mitText) {
      const html = await (await page.request.get(href)).text();
      expect(html, href).not.toContain('class="themenwege"');
    }

    const thema = spaeter.filter({ hasText: s.themaName }).first();
    await expect(thema).toBeHidden();
    await page.getByText(s.zahlwort).click();
    await thema.click();
    await expect(page).toHaveURL(new RegExp(`${s.themenSeite}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(s.themaName);
  });

  test(`${s.kuerzel}: Artikel-Dialog öffnet sich, Escape schließt ihn, der Fokus kehrt zum Auslöser zurück`, async ({ page }) => {
    await page.goto(s.uebersicht);
    const karte = page.locator('.aufschlag');
    await expect(karte).toBeVisible();
    const titel = normalisiere(await karte.getByRole('heading').textContent());
    const ausloeser = karte.getByRole('button', { name: `${w.artikel.weiter}: ${titel}`, exact: true });

    await ausloeser.click();
    const dialog = page.getByRole('dialog', { name: titel, exact: true });
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(ausloeser).toBeFocused();
  });

  test(`${s.kuerzel}: Themenseite mit Text: h1 ist der Themenname, der aktuelle Thema-Link trägt aria-current`, async ({ page }) => {
    await page.goto(`${s.uebersicht}/allah`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Allah');

    const themenListe = page.getByRole('list', { name: w.themen.titel, exact: true });
    await expect(themenListe.getByRole('link', { name: 'Allah', exact: true })).toHaveAttribute('aria-current', 'page');
    // Negativ: genau ein Thema ist als aktuell markiert.
    await expect(themenListe.locator('[aria-current="page"]')).toHaveCount(1);
  });

  test(`${s.kuerzel}: Themenseite ohne Text: sofort die Wege weiter, keine zweite Wand; Nachbar und Einband führen zu einem Text`, async ({
    page,
  }) => {
    await page.goto(s.themenSeite);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(s.themaName);
    await expect(page.locator('.themenwege').getByRole('link').nth(2)).toBeVisible();
    await expect(page.getByRole('list', { name: w.themen.titel, exact: true })).toHaveCount(0);
    const nachbar = page.locator('.nischenweg[rel="next"]');
    await expect(nachbar).toBeInViewport();
    const weiter = page.locator('[data-weiter="islam"]').getByRole('link');
    await expect(weiter).toHaveAttribute('rel', 'next');
    await expect(weiter).toHaveAttribute('href', new RegExp(`^${s.uebersicht}/(?!mosque$)[^/]+$`));
    await expect(weiter).toHaveAttribute('href', (await nachbar.getAttribute('href')) ?? '');
  });
}
