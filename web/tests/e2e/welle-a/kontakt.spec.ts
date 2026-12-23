import { expect, test } from '@playwright/test';
import kontakt from '../../../messages/bereiche/kontakt.json';

/**
 * E2E Welle A (Kennung A23b), Ablauf 5: Kontakt. Die Kartenfläche der Anfahrt zeigt den Hinweis zur Datenübertragung;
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

test('ohne bestätigte Koordinaten gibt es keine Kartenfläche und keinen Ladeknopf', async ({ page }) => {
  // Negativfall zum Hinweis: Solange die Lage nicht bestätigt ist (M-010), gibt es weder Einbettung noch Ladeknopf –
  // und auch keine Ersatzfläche: Die Anfahrt zeigt nur die Wege, ohne Platzhalter „[…]“.
  await page.goto('/kontakt');
  const anfahrt = page.getByRole('region', { name: t.anfahrt.titel, exact: true });
  await expect(anfahrt.getByRole('heading', { level: 3, name: t.anfahrt.auto, exact: true })).toBeVisible();
  await expect(anfahrt.getByRole('button', { name: t.karte.laden, exact: true })).toHaveCount(0);
  await expect(anfahrt.locator('iframe')).toHaveCount(0);
  await expect(anfahrt.locator('.streifen-platzhalter')).toHaveCount(0);
  await expect(anfahrt).not.toContainText(/\[[^\]]*\]/);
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
