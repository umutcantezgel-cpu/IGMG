import { expect, test } from '@playwright/test';
import kontakt from '../../../messages/bereiche/kontakt.json';

/**
 * E2E Welle A (Kennung A23b), Ablauf 5: Kontakt. Der Abschnitt „Anfahrt“ steht erst mit Anschrift oder Lage da (Welle 21, B3), seine
 * Kartenfläche zeigt den Hinweis zur Datenübertragung;
 * beim Laden der Seite gibt es keine Anfrage an fremde Hosts (die Karte lädt erst nach einem Klick). Angaben, die noch
 * Platzhalter „[…]“ der Gemeinde sind, erscheinen nicht. Texte aus messages/bereiche/kontakt.json (de).
 */

const t = kontakt.de.kontakt;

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

test('Kartenfläche der Anfahrt zeigt den Hinweis zur Datenübertragung', async ({ page }) => {
  // Gewolltes Verhalten (M-010): Ohne bestätigte Koordinaten wird keine Karte angeboten, also fließen keine Daten und der
  // Hinweis entfällt – geprüft im Negativfall unten. Mit Koordinaten im Testbestand diesen Test aktivieren.
  test.skip(true, 'Karte und Hinweis erst mit bestätigten Koordinaten (M-010)');
  await page.goto('/kontakt');
  const anfahrt = page.getByRole('region', { name: t.anfahrt.titel, exact: true });
  await expect(anfahrt.getByText(t.karte.hinweis, { exact: true })).toBeVisible();
});

test('ohne Anschrift und Koordinaten gibt es keinen Abschnitt „Anfahrt“, kein Schild dorthin und keine Karte', async ({ page }) => {
  // Negativfall zum Hinweis: Solange Anschrift und Lage fehlen (M-010), gibt es weder Einbettung noch Ladeknopf noch
  // Ersatzfläche. Der Umschlag sagt offen, dass die Anschrift fehlt; der Anker #karte führt zu den Wegen am Besuchsweg.
  await page.goto('/kontakt#karte');
  const inhalt = page.locator('main');
  await expect(inhalt.getByText(t.adresse.fehlt)).toBeVisible();
  await expect(inhalt.getByRole('region', { name: t.anfahrt.titel, exact: true })).toHaveCount(0);
  await expect(inhalt.getByRole('link', { name: t.moechte.weg, exact: true })).toHaveCount(0);
  await expect(inhalt.getByRole('button', { name: t.karte.laden, exact: true })).toHaveCount(0);
  await expect(inhalt.locator('iframe')).toHaveCount(0);
  await expect(inhalt.locator('.streifen-platzhalter')).toHaveCount(0);

  const ziel = inhalt.locator('#karte');
  await expect(ziel).toHaveCount(1);
  await expect(ziel).toBeInViewport();
  await expect(ziel.getByRole('heading', { level: 3, name: t.besuch.hinkommen, exact: true })).toBeVisible();
  await expect(ziel).not.toContainText(/\[[^\]]*\]/);
});

test('Wegweiser: jedes Schild dieser Seite führt zu einem Abschnitt; am Telefon stehen drei, der Rest klappt auf', async ({
  page,
}, testInfo) => {
  await page.goto('/kontakt');
  const weg = page.getByRole('navigation', { name: t.moechte.titel, exact: true });
  // Unter den Schildern steht die stille Zeile für einen Todesfall; sie ist kein Schild (Welle 24)
  const trauer = weg.getByRole('link', { name: t.moechte.trauer, exact: true });
  await expect(trauer).toBeVisible();
  const schilder = weg.locator('a.wegweiser-schild:visible');
  if (testInfo.project.name === 'telefon') {
    await expect(schilder).toHaveCount(3);
    await weg.getByText(t.moechte.anderes, { exact: true }).click();
  }
  await expect(schilder).toHaveCount(6);
  for (const ziel of await schilder.evaluateAll((alle) => alle.map((a) => a.getAttribute('href') ?? '')))
    if (ziel.startsWith('#')) await expect(page.locator(ziel)).toHaveCount(1);
  // Schreiben: ein Tipp bis zum Formular
  await schilder.filter({ hasText: t.moechte.nachricht }).click();
  await expect(page.locator('#nachricht').getByRole('heading', { level: 2 })).toBeInViewport();
});

test('Briefmarken: ein Tipp setzt den Betreff, der zweite nimmt ihn zurück; ein eigener Betreff bleibt', async ({ page }) => {
  await page.goto('/kontakt');
  const rolle = page.getByRole('region', { name: t.angebote.titel, exact: true });
  const [erste, zweite] = [rolle.getByRole('button').nth(0), rolle.getByRole('button').nth(1)];
  const betreff = page.locator('#nachricht form [name="betreff"]');
  await expect(async () => {
    await erste.click();
    await expect(erste).toHaveAttribute('aria-pressed', 'true', { timeout: 1000 });
  }).toPass();
  const thema = (await erste.innerText()).replaceAll('\u00ad', '').replace(/\s+/g, ' ').trim();
  await expect(betreff).toHaveValue(thema);
  await expect(page.locator('#brief-marke')).toContainText(thema);
  await zweite.click();
  await expect(erste).toHaveAttribute('aria-pressed', 'false');
  await expect(betreff).not.toHaveValue(thema);
  await zweite.click();
  await expect(betreff).toHaveValue('');
  await betreff.fill('Eigener Betreff (Test)');
  await erste.click();
  await expect(betreff).toHaveValue('Eigener Betreff (Test)');
});

test('Öffnungszeiten stehen im Inhalt genau einmal', async ({ page }) => {
  await page.goto('/kontakt');
  const text = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
  const zeiten = text.match(/\d{1,2}:\d{2}–\d{1,2}:\d{2}/g) ?? [];
  expect(zeiten.length).toBeGreaterThan(0);
  expect(new Set(zeiten).size).toBe(zeiten.length);
});

test('Angaben, die die Gemeinde noch nicht geliefert hat, erscheinen nicht als Platzhalter „[…]“', async ({ page }) => {
  // Beispielbestand: Adresse, Telefon, Notfallnummer, Haltestelle und Linien sind Platzhalter – ihre Zeilen entfallen,
  // E-Mail, Formular und Öffnungszeiten bleiben.
  await page.goto('/kontakt');
  const inhalt = page.locator('main');
  await expect(inhalt.getByRole('heading', { level: 2, name: t.kontaktdaten.titel, exact: true })).toBeVisible();
  await expect(inhalt.getByRole('heading', { level: 2, name: t.oeffnungszeiten.titel, exact: true })).toBeVisible();
  await expect(inhalt.locator('a[href^="mailto:"]').first()).toBeVisible();
  await expect(inhalt.getByRole('heading', { level: 2, name: t.notfall.titel, exact: true })).toHaveCount(0);
  await expect(inhalt.getByRole('heading', { level: 2, name: t.adresse.titel, exact: true })).toHaveCount(0);
  await expect(inhalt.getByRole('heading', { level: 3, name: t.anfahrt.oeffentlich, exact: true })).toHaveCount(0);
  await expect(inhalt).not.toContainText(/\[[^\]]*\]/);
});

test('beim Laden der Kontaktseite keine Anfrage an fremde Hosts', async ({ page, baseURL }) => {
  const anfragen: string[] = [];
  page.on('request', (anfrage) => anfragen.push(anfrage.url()));

  await page.goto('/kontakt');
  await expect(page.getByRole('heading', { level: 1, name: t.titel, exact: true })).toBeVisible();
  await page.waitForLoadState('networkidle');

  const eigenerHost = new URL(baseURL ?? 'http://localhost:3100').host;
  const fremd = anfragen.filter((adresse) => {
    const ziel = new URL(adresse);
    return (ziel.protocol === 'http:' || ziel.protocol === 'https:') && ziel.host !== eigenerHost;
  });
  expect(fremd).toEqual([]);
});

test('Besuchsweg: Auch „Geschlossen“ und die langen Wörter passen auf ein schmales Telefon', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.clock.setFixedTime(new Date('2026-12-23T02:00:00Z'));
  await page.goto('/kontakt');
  const weg = page.locator('.besuchsweg');
  await expect(weg.locator('[data-offen="nein"]')).toBeVisible();
  const zuBreit = await weg.locator('h3, li li, p, strong').evaluateAll((alle) =>
    alle
      .filter((e) => {
        const strecke = document.createRange();
        strecke.selectNodeContents(e);
        return strecke.getBoundingClientRect().right > window.innerWidth;
      })
      .map((e) => e.textContent),
  );
  expect(zuBreit).toEqual([]);
});
