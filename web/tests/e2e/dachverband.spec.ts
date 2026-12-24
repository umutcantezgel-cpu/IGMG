import { expect, test, type Page } from '@playwright/test';
import dachverband from '../../messages/bereiche/dachverband.json';
import kontakt from '../../messages/bereiche/kontakt.json';

/**
 * E2E „Aus dem Dachverband“ (Plan Marktstart P3, E-044 Nr. 2): Startseite mit dem Weg zu den Freitagspredigten,
 * Kasten auf /nachrichten, Karte auf /islamisches-wissen, Abschnitt auf den Organisationsseiten
 * (KT ja, AT nein). Nur Links mit `rel="noopener noreferrer"`, beim Laden keine Anfrage an igmg.org (K-14). Daten aus dem
 * Seed (`drizzle/seeds/bereiche/dachverband.ts`), Texte aus messages. Die Predigt im Seed ist älter als sieben Tage: Start und
 * Wissen zeigen dann keinen Titel und kein Datum (`frischeHutba`, Unit-Test), nur den Weg zu allen Predigten. Der Konzept-Hinweis gilt als gesehen.
 */
const T = dachverband.de.dachverband;
const TR = dachverband.tr.dachverband;
const K = kontakt.de.kontakt.besuch;
/** Neueste Freitagspredigt im Seed (Feed vom 22.10.2026, Freitag 23.10.2026); der Seed selbst zieht Server-Module nach. */
const neueste = {
  titel: { de: 'Mit Würde gegen Islamfeindlichkeit' },
};

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    try {
      window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1');
    } catch {
      // Kein Speicher verfügbar: der Hinweis bleibt sichtbar.
    }
  });
});

/** Alle Anfragen beim Laden einer Seite mitschreiben (inklusive Unterressourcen). */
function protokolliere(page: Page): string[] {
  const anfragen: string[] = [];
  page.on('request', (a) => anfragen.push(a.url()));
  return anfragen;
}
const anIgmg = (anfragen: string[]) => anfragen.filter((u) => /(^|\.)igmg\.org|igmgreisen\.com|hasene\.org/.test(new URL(u).hostname));

test('Startseite: ohne Predigt dieser Woche der Weg zu allen Predigten, nichts Altes; keine Anfrage an igmg.org', async ({ page }) => {
  const anfragen = protokolliere(page);
  await page.goto('/');
  const abschnitt = page.getByRole('region', { name: T.abschnitt.titel, exact: true });
  await abschnitt.scrollIntoViewIfNeeded();
  await expect(abschnitt).toBeVisible();
  await expect(abschnitt.getByRole('heading', { level: 3, name: T.hutba.jedenFreitag, exact: true })).toBeVisible();
  await expect(abschnitt).not.toContainText(neueste.titel.de);
  await expect(abschnitt).not.toContainText('Freitagspredigt vom');
  const alle = abschnitt.getByRole('link', { name: `${T.abschnitt.alleHutbas}: ${T.externeSeite}` });
  await expect(alle).toHaveAttribute('href', 'https://www.igmg.org/freitagspredigt/');
  await expect(alle).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(abschnitt.getByRole('link', { name: T.abschnitt.mehrIgmg })).toHaveAttribute('href', '/igmg');
  // Nur die Predigten (Welle 21): Die Meldungen des Verbands stehen auf /nachrichten
  await expect(abschnitt.getByRole('link')).toHaveCount(2);
  await expect(abschnitt.getByRole('link', { name: new RegExp(`^${T.karte.lesen}`) })).toHaveCount(0);
  // keine Bilder oder Einbettungen vom Dachverband, keine Anfrage beim Laden (K-14)
  await expect(abschnitt.locator('img, iframe')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(anIgmg(anfragen)).toEqual([]);
});

test('Startseite endet mit der offenen Tür: „Besucher willkommen“ und genau ein Weg zum Besuch', async ({ page }) => {
  await page.goto('/');
  const letzter = page.locator('main section').last();
  await expect(letzter.getByRole('heading', { level: 2 })).toHaveText(K.titel);
  await expect(letzter.getByRole('link')).toHaveCount(1);
  await expect(letzter.getByRole('link', { name: K.vereinbaren })).toHaveAttribute('href', '/kontakt#kontakt-besuch');
});

test('Startseite auf Türkisch: türkische Texte und der türkische Weg zu den Predigten', async ({ page }) => {
  await page.goto('/tr');
  const abschnitt = page.getByRole('region', { name: TR.abschnitt.titel, exact: true });
  await abschnitt.scrollIntoViewIfNeeded();
  await expect(abschnitt.getByRole('heading', { level: 3, name: TR.hutba.jedenFreitag, exact: true })).toBeVisible();
  await expect(abschnitt.getByRole('link', { name: new RegExp(`^${TR.abschnitt.alleHutbas}`) })).toHaveAttribute('hreflang', 'tr');
});

test('/nachrichten: Kasten „Aus dem Dachverband“ mit den fünf neuesten Einträgen', async ({ page }) => {
  const anfragen = protokolliere(page);
  await page.goto('/nachrichten');
  const kasten = page.getByRole('region', { name: T.abschnitt.kennung, exact: true });
  await expect(kasten).toBeVisible();
  await expect(kasten.getByRole('listitem')).toHaveCount(5);
  await expect(kasten.getByRole('heading', { level: 3 }).first()).toHaveText(neueste.titel.de);
  await page.waitForLoadState('networkidle');
  expect(anIgmg(anfragen)).toEqual([]);
});

test('/islamisches-wissen: Tafel der Freitagspredigten vor den Wissensinhalten, ohne Auszug', async ({ page }) => {
  await page.goto('/islamisches-wissen');
  const karte = page.getByRole('article', { name: T.hutba.jedenFreitag, exact: true });
  await expect(karte).toBeVisible();
  await expect(karte.getByRole('heading', { level: 2 })).toBeVisible();
  await expect(karte).not.toContainText(neueste.titel.de);
  await expect(karte.getByRole('link')).toHaveAttribute('rel', 'noopener noreferrer');
});

test.describe('Organisationsseiten', () => {
  test('KT zeigt „Bayram unter Nachbarn“ mit Link zur IGMG', async ({ page }) => {
    await page.goto('/organisationen/kadin-teskilati');
    const abschnitt = page.getByRole('region', { name: T.abschnitt.organisationTitel, exact: true });
    await expect(abschnitt).toBeVisible();
    await expect(abschnitt.getByRole('heading', { level: 4, name: 'Bayram unter Nachbarn' })).toBeVisible();
    const link = abschnitt.getByRole('link', { name: `${T.karte.lesen}: Bayram unter Nachbarn` });
    await expect(link).toHaveAttribute('href', 'https://www.igmg.org/bayram-unter-nachbarn-aktion-erfolgreich-durchgefuehrt/');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('AT zeigt keinen Abschnitt „Aus dem Dachverband“', async ({ page }) => {
    await page.goto('/organisationen/ana-teskilati');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('region', { name: T.abschnitt.organisationTitel, exact: true })).toHaveCount(0);
  });
});
