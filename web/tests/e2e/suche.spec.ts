import { expect, test } from '@playwright/test';
import de from '../../messages/de.json';
import suche from '../../messages/bereiche/suche.json';

/** D-S1 (ADR 0013): Suche über den Kopf erreichbar, Treffer in der Sprache, ohne JavaScript nutzbar, Ergebnisse führen zum Inhalt. */
const SPRACHEN = [
  { kuerzel: 'de', start: '/', wort: 'Gebetszeiten' },
  { kuerzel: 'en', start: '/en', wort: 'prayer' },
] as const;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

for (const s of SPRACHEN) {
  const t = suche[s.kuerzel].suche;
  test(`${s.kuerzel}: Kopf → Suche → Treffer → Inhalt`, async ({ page }) => {
    await page.goto(s.start);
    const feld = page.getByRole('main').getByRole('searchbox', { name: t.feld });
    // Die Lupe öffnet auf jeder Breite das Suchfenster, der Fokus steht im Feld
    await page.getByRole('banner').getByRole('button', { name: t.kopfLink, exact: true }).click();
    const fenster = page.getByRole('dialog', { name: t.fenster });
    await expect(fenster.getByRole('searchbox', { name: t.feld })).toBeFocused();
    await page.keyboard.type(s.wort);
    await page.keyboard.press('Enter');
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

test('Lupe schneller als das Skript: Der Fokus kommt nach, sobald die Seite geladen ist', async ({ page }) => {
  const t = suche.de.suche;
  let los = () => {};
  const warten = new Promise<void>((r) => (los = r));
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    await warten;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  await page.getByRole('banner').getByRole('button', { name: t.kopfLink, exact: true }).click();
  const fenster = page.getByRole('dialog', { name: t.fenster });
  await expect(fenster).toBeVisible();
  los();
  await expect(fenster.getByRole('searchbox', { name: t.feld })).toBeFocused();
});

test('Telefonmenü: Das Suchfeld öffnet dasselbe Fenster; ohne Fenster führt /suche zum Ziel', async ({ page }) => {
  const t = suche.de.suche;
  const menue = page.getByRole('button', { name: de.kopf.menueOeffnen, exact: true });
  await page.goto('/');
  if (await menue.isVisible()) {
    await menue.click();
    await page.locator('dialog[open]').getByRole('button', { name: t.kopfLink }).click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    const fenster = page.getByRole('dialog', { name: t.fenster });
    await expect(fenster.getByRole('searchbox', { name: t.feld })).toBeFocused();
  }
  await page.goto('/suche');
  await expect(page.getByRole('heading', { level: 1, name: t.titel })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: t.leer })).toBeVisible();
  const feld = page.getByRole('main').getByRole('searchbox', { name: t.feld });
  await feld.fill('Gebetszeiten');
  await feld.press('Enter');
  await expect(page).toHaveURL(/\?q=Gebetszeiten(?:&bereich=alle)?$/);
});

test('Vorschläge beim Tippen: Sure über die Nummer, Pfeiltaste in die Liste, Escape schließt', async ({ page }) => {
  const t = suche.de.suche;
  await page.goto('/kontakt');
  const fenster = page.getByRole('dialog', { name: t.fenster });
  const feld = fenster.getByRole('searchbox', { name: t.feld });
  // Das Tastenkürzel wirkt, sobald die Seite ihr Programm geladen hat; vorher noch einmal drücken
  await expect(async () => {
    if (!(await fenster.isVisible())) await page.keyboard.press('Control+k');
    await expect(feld).toBeFocused({ timeout: 1000 });
  }).toPass();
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

test('Suchfenster ist nachsichtig: Stichwort, Tippfehler, und ohne Vorschlag stehen die häufigsten Anliegen da', async ({ page }) => {
  const t = suche.de.suche;
  await page.goto('/impressum');
  const fenster = page.getByRole('dialog', { name: t.fenster });
  const feld = fenster.getByRole('searchbox', { name: t.feld });
  await expect(async () => {
    if (!(await fenster.isVisible())) await page.keyboard.press('Control+k');
    await expect(feld).toBeFocused({ timeout: 1000 });
  }).toPass();
  const vorschlag = fenster.getByRole('list', { name: t.sofort.liste }).getByRole('link');
  const anliegen = fenster.locator('nav[aria-labelledby="suchfenster-moechte"] a');
  for (const [wort, ziel] of [
    ['Parken', '/kontakt'],
    ['gebetszeten', '/gebetszeiten'],
  ] as const) {
    await feld.fill(wort);
    await expect(vorschlag.first()).toHaveAttribute('href', ziel);
    await expect(anliegen.first()).toBeHidden();
  }
  await feld.fill('xqzwv');
  await expect(fenster.getByText(t.sofort.vielleicht)).toBeVisible();
  await expect(vorschlag).toHaveCount(0);
  await expect(anliegen.first()).toBeVisible();
});

test('Stichwort ohne Treffer im Text: Was die Vorschläge kennen, steht auch auf der Trefferseite', async ({ page }) => {
  const t = suche.de.suche;
  for (const [wort, ziel] of [
    ['cuma', '/gebetszeiten'],
    ['adresse', '/kontakt'],
  ]) {
    await page.goto(`/suche?q=${wort}`);
    await expect(page.getByRole('navigation', { name: t.direkt }).getByRole('link').first()).toHaveAttribute('href', ziel);
    await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText(new RegExp(`^\\d+ Treffer für „${wort}“$`));
  }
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
