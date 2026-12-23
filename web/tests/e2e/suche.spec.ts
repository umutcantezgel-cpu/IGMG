import { expect, test } from '@playwright/test';
import de from '../../messages/de.json';
import en from '../../messages/en.json';
import suche from '../../messages/bereiche/suche.json';

/** D-S1 (ADR 0013): Suche über den Kopf erreichbar, Treffer in der Sprache, ohne JavaScript nutzbar, Ergebnisse führen zum Inhalt. */
const SPRACHEN = [
  { kuerzel: 'de', start: '/', pfad: '/suche', wort: 'Gebetszeiten', menue: de.kopf.menueOeffnen },
  { kuerzel: 'en', start: '/en', pfad: '/en/search', wort: 'prayer', menue: en.kopf.menueOeffnen },
] as const;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

for (const s of SPRACHEN) {
  const t = suche[s.kuerzel].suche;
  test(`${s.kuerzel}: Kopf → Suche → Treffer → Inhalt`, async ({ page }) => {
    await page.goto(s.start);
    const feld = page.getByRole('main').getByRole('searchbox', { name: t.feld });
    if ((page.viewportSize()?.width ?? 1440) < 640) {
      // Unter 640 px steht die Suche im Telefonmenü (Platz in der Kopfzeile, Tor B/C) und führt auf die Suchseite
      await page.getByRole('button', { name: s.menue, exact: true }).click();
      await page.getByRole('banner').getByRole('link', { name: t.kopfLink, exact: true }).filter({ visible: true }).click();
      await expect(page).toHaveURL(new RegExp(`${s.pfad}$`));
      await expect(page.getByRole('heading', { level: 1, name: t.titel })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2, name: t.leer })).toBeVisible();
      await feld.fill(s.wort);
      await feld.press('Enter');
    } else {
      // Sonst öffnet die Lupe das Suchfenster, der Fokus steht im Feld
      await page.getByRole('banner').getByRole('button', { name: t.kopfLink, exact: true }).click();
      const fenster = page.getByRole('dialog', { name: t.fenster });
      await expect(fenster.getByRole('searchbox', { name: t.feld })).toBeFocused();
      await page.keyboard.type(s.wort);
      await page.keyboard.press('Enter');
    }
    // Mit freigeschalteter Hadith-Sammlung schickt das Formular den Bereichsfilter mit (`bereich=alle`)
    await expect(page).toHaveURL(new RegExp(`\\?q=${s.wort}(?:&bereich=alle)?$`));
    const liste = page.getByRole('main').getByRole('listitem');
    await expect(liste.first()).toBeVisible();
    await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toContainText(s.wort);
    await expect(feld).toHaveValue(s.wort);
    const titel = (await liste.first().getByRole('link').innerText()).trim();
    await liste.first().getByRole('link').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(titel);
  });
}

test('Vorschläge beim Tippen: Sure über die Nummer, Pfeiltaste in die Liste, Escape schließt', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1440) < 640, 'Das Suchfenster gibt es ab 640 px');
  const t = suche.de.suche;
  await page.goto('/kontakt');
  await page.keyboard.press('Control+k');
  const fenster = page.getByRole('dialog', { name: t.fenster });
  const feld = fenster.getByRole('searchbox', { name: t.feld });
  await expect(feld).toBeFocused();
  await page.keyboard.type('36');
  const vorschlag = fenster.getByRole('list', { name: t.sofort.liste }).getByRole('link');
  await expect(vorschlag).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await expect(vorschlag).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(feld).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/quran\/36$/);
  await expect(fenster).toBeHidden();
});

test('ohne Treffer: Hinweis; Seite nicht indexiert', async ({ page }) => {
  const t = suche.de.suche;
  await page.goto('/suche?q=xyzunbekannt');
  // Mit Datenbank „Keine Treffer“; ohne (Beispielmodus, Titel-Index) der Hinweis auf die Titel-Suche
  const texte = [t.keine, t.statisch.keine].map((x) => x.replace('{begriff}', 'xyzunbekannt'));
  await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText(
    new RegExp(`^(?:${texte.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})$`),
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test.describe('ohne JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('GET-Formular liefert Treffer', async ({ page }) => {
    await page.goto('/suche');
    await page.getByRole('main').getByRole('searchbox', { name: suche.de.suche.feld }).fill('Gebetszeiten');
    await page.getByRole('main').getByRole('button', { name: suche.de.suche.absenden }).click();
    await expect(page.getByRole('main').getByRole('listitem').first()).toBeVisible();
  });
});
