import { expect, test } from '@playwright/test';
import de from '../../../messages/lernapp/de.json';
import { leseLernstandEin } from './lernstand';

/** Wortschatz (PLAN §3.1): leer mit den Kursen, nach dem Üben mit Wort, Übersetzung und Selbsttest. */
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
