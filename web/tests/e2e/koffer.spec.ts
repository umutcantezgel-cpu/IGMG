import { expect, test, type Page } from '@playwright/test';

/** Welle 24: der Koffer mit den zehn Fragen. Bis jemand das Kontaktformular selbst absendet, bleibt alles in diesem Browser. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

const ding = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) });

test('Frage öffnen, erzählen, wiederfinden, der Gemeinde geben und löschen', async ({ page }) => {
  const gesendet: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET') gesendet.push(`${r.method()} ${r.url()}`);
  });
  await page.goto('/zehn-fragen');
  await expect(page.getByRole('button', { name: 'Der Gemeinde geben' })).toHaveCount(0);

  await ding(page, 'Fahrkarte').click();
  const frage = page.getByRole('dialog', { name: 'Almanya’ya geldiğin ilk gün nasıldı?' });
  await expect(frage.getByText('Wie war dein erster Tag in Deutschland?')).toBeVisible();
  // Alles auf einem Bildschirm: Die Frage soll man vorlesen können, ohne zu rollen
  expect(await frage.evaluate((d) => d.scrollHeight - d.clientHeight)).toBeLessThanOrEqual(0);
  await frage.getByLabel('Jahr, ungefähr').fill('1972');
  await frage.getByLabel('Stichworte').fill('Beispiel: Am Bahnhof war es kalt.');
  await page.keyboard.press('Escape');
  await expect(frage).toBeHidden();
  await expect(ding(page, 'Fahrkarte')).toBeFocused();
  await expect(page.locator('.koffer')).toHaveAttribute('data-da', 'fahrkarte');

  await page.reload();
  await expect(page.locator('.koffer')).toHaveAttribute('data-da', 'fahrkarte');

  await page.getByRole('button', { name: 'Der Gemeinde geben' }).click();
  const gabe = page.getByRole('dialog', { name: 'Der Gemeinde geben' });
  await gabe.getByRole('button', { name: 'Weiter zum Brief' }).click();
  await expect(gabe.getByText('Bitte zuerst die Person fragen, die erzählt hat.')).toBeVisible();
  await gabe.getByRole('checkbox', { name: /für ihre Chronik verwenden/ }).check();
  await gabe.getByRole('button', { name: 'Weiter zum Brief' }).click();

  await page.waitForURL('**/kontakt#nachricht');
  await expect(page.locator('[name="betreff"]')).toHaveValue('Für die Chronik');
  await expect(page.locator('[name="nachricht"]')).toHaveValue(/1972[\s\S]*Am Bahnhof war es kalt/);
  expect(await page.evaluate(() => sessionStorage.getItem('igmg-brief'))).toBeNull();
  expect(gesendet).toEqual([]);

  await page.goto('/zehn-fragen');
  // Ein Doppeltipp fragt nur und löscht nichts
  await page.getByRole('button', { name: 'Alles löschen' }).dblclick();
  expect(await page.evaluate(() => localStorage.getItem('igmg-koffer'))).toContain('1972');
  await page.reload();
  await page.getByRole('button', { name: 'Alles löschen' }).click();
  await expect(page.getByText('Wirklich alles löschen?')).toBeVisible();
  await page.getByRole('button', { name: 'Ja, löschen' }).click();
  await expect(page.getByText('Der Koffer ist wieder leer.')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('igmg-koffer'))).toBeNull();
});

test('„Über uns“ endet mit dem Koffer', async ({ page }) => {
  await page.goto('/ueber-uns');
  await page.getByRole('link', { name: 'Den Koffer öffnen' }).click();
  await expect(page).toHaveURL(/\/zehn-fragen$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Der Koffer mit den zehn Fragen' })).toBeVisible();
});
