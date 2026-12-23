import { expect, test, type Page } from '@playwright/test';
import wissen from '../../../messages/bereiche/wissen.json';

/**
 * E2E Welle A (Kennung A23b), Ablauf 4 und 8: Islamisches Wissen. Übersicht mit Suche, Nischen als Wege zu
 * den Themen (Welle 20, vorher Filter), Artikel-Dialog mit Escape und Fokusrückgabe; Themenseite mit h1 als Themenname und aktuellem Thema-Link
 * mit aria-current. Alle drei Sprachen mit den lokalisierten Pfaden aus src/i18n/routing.ts. Texte aus
 * messages/bereiche/wissen.json. Die Themennamen kommen aus dem Seed (drizzle/seeds/bereiche/wissen.ts, Thema „mosque“).
 */

const SPRACHEN = [
  {
    kuerzel: 'de',
    lokal: 'de',
    uebersicht: '/islamisches-wissen',
    themenSeite: '/islamisches-wissen/mosque',
    themaName: 'Moschee',
    texte: wissen.de.wissen,
  },
  {
    kuerzel: 'tr',
    lokal: 'tr',
    uebersicht: '/tr/islami-bilgiler',
    themenSeite: '/tr/islami-bilgiler/mosque',
    themaName: 'Cami',
    texte: wissen.tr.wissen,
  },
  {
    kuerzel: 'en',
    lokal: 'en',
    uebersicht: '/en/islamic-knowledge',
    themenSeite: '/en/islamic-knowledge/mosque',
    themaName: 'Mosque',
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

/** Der Artikel-Reiter der Übersicht: Sein Panel ist das einzige sichtbare Artikelfeld. */
function artikelFeld(seite: Page, w: (typeof SPRACHEN)[number]['texte']) {
  return seite.getByRole('tabpanel', { name: w.reiter.artikel, exact: true });
}

for (const s of SPRACHEN) {
  const w = s.texte;

  test(`${s.kuerzel}: Suche filtert die Artikel; ohne Treffer erscheint der Leerzustand; eine leere Suche zeigt alle`, async ({ page }) => {
    await page.goto(s.uebersicht);
    const suche = page.getByRole('searchbox', { name: w.suche.label, exact: true });
    const artikel = artikelFeld(page, w);
    const karten = artikel.getByRole('article');
    await expect(karten.first()).toBeVisible();

    const titel = (await artikel.getByRole('heading', { level: 4 }).allTextContents()).map(normalisiere);
    const gesamt = titel.length;
    const ersterTitel = titel[0];
    const treffer = titel.filter((t) => t.toLocaleLowerCase(s.lokal).includes(ersterTitel.toLocaleLowerCase(s.lokal))).length;

    await suche.fill(ersterTitel);
    await expect(karten).toHaveCount(treffer);
    await expect(artikel.getByRole('heading', { level: 4, name: ersterTitel, exact: true })).toBeVisible();

    await suche.fill('zz-kein-treffer-zz');
    await expect(karten).toHaveCount(0);
    await expect(artikel.getByText(w.artikel.leer, { exact: true })).toBeVisible();

    await suche.fill('');
    await expect(karten).toHaveCount(gesamt);
    await expect(artikel.getByText(w.artikel.leer, { exact: true })).toHaveCount(0);
  });

  test(`${s.kuerzel}: Jede Nische führt zu ihrem Thema, eine Artikelzeile ohne Text ebenso`, async ({ page }) => {
    await page.goto(s.uebersicht);
    const themen = page.getByRole('list', { name: w.themen.titel, exact: true }).getByRole('link');
    expect(await themen.count()).toBeGreaterThan(0);
    for (const nische of await themen.all()) await expect(nische).toHaveAttribute('href', new RegExp(`^${s.uebersicht}/[^/]+$`));
    // Jede Zeile hat genau einen Weg: Text im Dialog oder, solange er fehlt, das Thema
    for (const karte of await artikelFeld(page, w).getByRole('article').all())
      await expect(karte.getByRole('button').or(karte.getByRole('link'))).toHaveCount(1);

    await themen.filter({ hasText: s.themaName }).first().click();
    await expect(page).toHaveURL(new RegExp(`${s.themenSeite}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(s.themaName);
  });

  test(`${s.kuerzel}: Artikel-Dialog öffnet sich, Escape schließt ihn, der Fokus kehrt zum Auslöser zurück`, async ({ page }) => {
    await page.goto(s.uebersicht);
    const karte = artikelFeld(page, w).getByRole('article').first();
    await expect(karte).toBeVisible();
    const titel = normalisiere(await karte.getByRole('heading', { level: 4 }).textContent());
    const ausloeser = karte.getByRole('button', { name: `${w.artikel.weiter}: ${titel}`, exact: true });

    await ausloeser.click();
    const dialog = page.getByRole('dialog', { name: titel, exact: true });
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(ausloeser).toBeFocused();
  });

  test(`${s.kuerzel}: Themenseite: h1 ist der Themenname, der aktuelle Thema-Link trägt aria-current`, async ({ page }) => {
    await page.goto(s.themenSeite);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(s.themaName);

    const themenListe = page.getByRole('list', { name: w.themen.titel, exact: true });
    await expect(themenListe.getByRole('link', { name: s.themaName, exact: true })).toHaveAttribute('aria-current', 'page');
    // Negativ: genau ein Thema ist als aktuell markiert.
    await expect(themenListe.locator('[aria-current="page"]')).toHaveCount(1);
  });

  test(`${s.kuerzel}: Themenseite ohne Text: Register mit mindestens drei Wegen; der Einband trägt das nächste Thema`, async ({ page }) => {
    await page.goto(s.themenSeite);
    const buch = page.locator('.themenbuch');
    await expect(buch.getByRole('link').nth(2)).toBeVisible();
    const weiter = page.locator('[data-weiter="islam"]').getByRole('link');
    await expect(weiter).toHaveAttribute('rel', 'next');
    await expect(weiter).toHaveAttribute('href', new RegExp(`^${s.uebersicht}/(?!mosque$)[^/]+$`));
  });
}
