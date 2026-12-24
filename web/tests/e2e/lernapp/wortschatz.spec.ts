import { expect, test } from '@playwright/test';
import de from '../../../messages/lernapp/de.json';
import { formatiere } from '../../../src/lib/lernapp/format';
import { leseLernstandEin } from './lernstand';

/**
 * Wortschatz (PLAN §3.1): leer mit den Kursen, nach dem Üben mit Wort, Übersetzung und Selbsttest. Nach einer Lektion des
 * Schrift-Vorkurses (ohne Wörter und ohne Karten) stehen ihre Buchstaben im Schrank, und „Wiederholen“ bietet sie noch einmal an.
 */
const t = de.wortschatz;

test('Wortschatz: ohne Lernstand stehen die Kurse zur Wahl', async ({ page }) => {
  await page.goto('/lern-app/de/wortschatz');
  await expect(page.locator('#wortschatz-stand')).toContainText(t.leer);
  await expect(page.locator('#wortschatz-stand').getByRole('link', { name: 'Türkisch' })).toBeVisible();
});

test('Wortschatz: geübte Wörter erscheinen und lassen sich verdeckt abfragen', async ({ page }) => {
  await leseLernstandEin(page, 'de', 'tr-aus-de', 'tr.a1.e01', ['tr.a1.e01.ad', 'tr.a1.e01.aksam']);
  await page.goto('/lern-app/de/wortschatz');
  const stand = page.locator('#wortschatz-stand');
  await expect(stand.getByText('akşam', { exact: true })).toBeVisible();
  await expect(stand.getByText('Abend', { exact: true })).toBeVisible();
  await stand.getByRole('button', { name: t.verdecken }).click();
  await expect(stand.getByText('Abend', { exact: true })).toHaveCount(0);
  await stand.getByRole('button', { name: /akşam/ }).click();
  await expect(stand.getByText('Abend', { exact: true })).toBeVisible();
  await stand.getByRole('searchbox').fill('aksam');
  await expect(stand.locator('ul').last().getByRole('listitem')).toHaveCount(1);
});

test('Wortschatz: Buchstaben aus dem Schrift-Vorkurs stehen offen; „Wiederholen“ bietet die Lektion noch einmal an', async ({ page }) => {
  await leseLernstandEin(page, 'de', 'ar-aus-de', 'ar.a1.e00-de', []);
  await page.goto('/lern-app/de/wortschatz');
  const stand = page.locator('#wortschatz-stand');
  const schubladen = stand.locator('button[data-buchstabe]');
  await expect(schubladen.first()).toBeVisible();
  const anzahl = await schubladen.count();
  expect(anzahl).toBeGreaterThan(0);
  expect(anzahl).toBeLessThan(28);
  await expect(stand.getByRole('heading', { name: formatiere(t.buchstaben, { n: anzahl }, 'de') })).toBeVisible();
  await expect(stand.getByText(t.leer)).toHaveCount(0);
  // Tastatur: Jede offene Schublade ist ein Knopf mit dem Namen ihres Buchstabens
  const be = stand.getByRole('button', { name: de.aufgaben2.schriftAr.namen.be, exact: true });
  await be.focus();
  await page.keyboard.press('Enter');
  await expect(be).toHaveAttribute('aria-pressed', 'true');
  await expect(stand.locator('#schriftkarte')).toContainText(de.aufgaben2.schriftAr.namen.be);

  await page.goto('/lern-app/de/ar-aus-de/wiederholen');
  const nochmal = page.locator('[data-noch-einmal] a').first();
  await expect(nochmal).toContainText(de.wiederholen.nochEinmal);
  await expect(nochmal).toHaveAttribute('href', `/lern-app/de/ar-aus-de/ueben?l=${encodeURIComponent('ar-aus-de.a1.e00-de.l01')}`);
});
