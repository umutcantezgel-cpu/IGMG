import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { angemeldetesKonto } from './hilfen/konto';

/**
 * Handbuch in der Verwaltung (Welle 29): Das Blatt „So geht das“ zeigt neben dem Formular das passende Kapitel, „Zeig es mir“ markiert
 * die Stellen, ein Sprung setzt den Fokus dorthin; beim Seitenwechsel blättert es weiter. Dazu Regal, Suche und Sprungwand.
 * Nur Desktop (Anmelde-Ratenlimit).
 */
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Verwaltungsabläufe nur einmal je Lauf');
  await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

test('„So geht das“ neben dem Formular, Regal und Suche', async ({ page }) => {
  test.setTimeout(120_000);
  await angemeldetesKonto(page, 'redaktion');
  await page.goto('/verwaltung/neuigkeiten/neu');
  const band = page.locator('[data-hilfeband]').filter({ visible: true });
  const blatt = page.getByRole('complementary', { name: 'So geht das' });
  await band.click();
  await expect(blatt.getByRole('heading', { name: 'Eine Neuigkeit schreiben' })).toBeVisible();

  // Die Seite bleibt bedienbar: Man schreibt im Formular weiter
  const titel = page.locator('main [name=titelDe]').filter({ visible: true });
  await titel.fill('Beispiel');
  await blatt.getByRole('button', { name: 'Zeig es mir' }).click();
  await expect(blatt.getByRole('status')).toContainText('Fünf Stellen sind markiert.');
  await expect(page.locator('.hb-stern:not(.hb-flieger)')).toHaveCount(5);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  await blatt.getByRole('button', { name: 'Zur Stelle 1 springen' }).press('Enter');
  await expect(titel).toBeFocused();

  // Escape nimmt zuerst die Sternchen weg, dann das Blatt; der Fokus geht zum Band
  await page.keyboard.press('Escape');
  await expect(page.locator('.hb-stern')).toHaveCount(0);
  await expect(blatt).toBeVisible();
  await blatt.getByRole('button', { name: 'Hilfe schließen' }).click();
  await expect(blatt).toBeHidden();
  await expect(band).toBeFocused();

  // „?“ öffnet es auch, und beim Seitenwechsel blättert es weiter
  await page.keyboard.press('?');
  await expect(blatt).toBeVisible();
  await page.getByRole('link', { name: 'Medien', exact: true }).filter({ visible: true }).first().click();
  await expect(blatt.getByRole('heading', { name: 'Ein Foto oder PDF hochladen' })).toBeVisible();

  // Regal: Suche beim Tippen und ohne Skript
  await page.goto('/verwaltung/hilfe?q=urkunde+drucken');
  await expect(page.getByRole('link', { name: /Urkunden für eine Gruppe drucken/ })).toBeVisible();
  await expect(blatt).toBeHidden();
  await page.getByLabel('Was möchtest du tun?').fill('foto hochladen');
  await page
    .getByRole('link', { name: /Ein Foto oder PDF hochladen/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/verwaltung\/hilfe\/redaktion#medien$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Ein Foto oder PDF hochladen' })).toBeInViewport();

  // Sprungwand: Auch eine Frage findet eine Antwort
  await page.keyboard.press('Control+k');
  await page.locator('dialog[open] input').fill('urkunde drucken');
  await expect(page.locator('dialog[open]').getByRole('link', { name: /Urkunden für eine Gruppe drucken/ })).toBeVisible();
});

test('Kapitel und Verzeichnis nur mit Sitzung', async ({ request }) => {
  for (const pfad of ['blatt?band=redaktion&kapitel=medien', 'verzeichnis']) {
    const antwort = await request.get(`/verwaltung/hilfe/${pfad}`, { maxRedirects: 0 });
    expect(antwort.status(), pfad).not.toBe(200);
  }
});
