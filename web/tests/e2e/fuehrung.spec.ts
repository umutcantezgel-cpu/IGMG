import { expect, test } from '@playwright/test';

/** Welle 24: „Stellen Sie Ihre Führung zusammen“ unter dem Raum. Aus der Auswahl wird ein Brief im Kontaktformular oder ein Heft. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

test('sechs Dinge, Gruppe und Zeit werden zum fertigen Brief', async ({ page }) => {
  await page.goto('/moschee-entdecken');
  const abschnitt = page.getByRole('region', { name: 'Stellen Sie Ihre Führung zusammen' });
  const ding = (name: string) => abschnitt.getByRole('checkbox', { name });
  // Vorgeschlagen sind drei; Leertaste wie in jedem Formular
  await expect(ding('Leuchter')).toBeChecked();
  // Der erste Druck kann vor dem Programm der Seite kommen
  await expect(async () => {
    if (!(await ding('Brunnen').isChecked())) await ding('Brunnen').press('Space');
    await expect(abschnitt.locator('.besuchsheft-ding')).toHaveCount(4, { timeout: 1_000 });
  }).toPass();
  for (const name of ['Tür', 'Uhren']) await ding(name).press('Space');
  await expect(abschnitt.getByRole('checkbox', { checked: true })).toHaveCount(6);
  await ding('Teppich').press('Space');
  await expect(ding('Teppich')).not.toBeChecked();
  await expect(abschnitt.getByRole('status')).toHaveText('Sechs Dinge passen ins Heft. Nehmen Sie zuerst eines heraus.');

  await abschnitt.getByText('Schulklasse', { exact: true }).click();
  await abschnitt.getByLabel('Personen').fill('24');
  await expect(abschnitt.getByText('Fest wird der Termin erst mit unserer Zusage.')).toBeVisible();
  // Mit gepflegten Öffnungszeiten drei Vorschläge, sonst ein freies Feld
  const vorschlag = abschnitt.locator('.fuehrung-zeit');
  if ((await vorschlag.count()) > 0) {
    await expect(vorschlag).toHaveCount(3);
    for (const v of await vorschlag.all()) await expect(v).toContainText('Vorschlag');
    await vorschlag.first().click();
    // Eine andere Gruppe bringt andere Vorschläge; die gewählte Zeit bleibt
    const gewaehlt = abschnitt.locator('[name="zeit"]:checked');
    const zeit = await gewaehlt.inputValue();
    for (const gruppe of ['Erwachsene', 'Schulklasse']) {
      await abschnitt.getByText(gruppe, { exact: true }).click();
      await expect(gewaehlt).toHaveValue(zeit);
      await expect(vorschlag).toHaveCount(3);
    }
  } else await abschnitt.getByRole('textbox', { name: 'Wunschzeit' }).fill('Ein Vormittag im Mai');

  await abschnitt.getByRole('button', { name: 'Anfrage schreiben' }).click();
  await page.waitForURL('**/kontakt#nachricht');
  await expect(page.locator('[name="betreff"]')).toHaveValue('Anfrage: Führung');
  await expect(page.locator('[name="nachricht"]')).toHaveValue(
    /Wer kommt: Schulklasse, 24 Personen\nWunschzeit: .+\nUns interessieren: Brunnen, Tür, Leuchter, Gebetsnische, Kanzel, Uhren/,
  );
  expect(await page.evaluate(() => sessionStorage.getItem('igmg-brief'))).toBeNull();
});

test('ohne Ding geht nichts los, und die Meldung steht im Bild', async ({ page }) => {
  await page.goto('/moschee-entdecken');
  const abschnitt = page.getByRole('region', { name: 'Stellen Sie Ihre Führung zusammen' });
  await expect(async () => {
    for (const name of ['Leuchter', 'Gebetsnische', 'Kanzel']) {
      const ding = abschnitt.getByRole('checkbox', { name });
      if (await ding.isChecked()) await ding.press('Space');
    }
    await expect(abschnitt.locator('.besuchsheft-ding')).toHaveCount(0, { timeout: 1_000 });
  }).toPass();
  for (const knopf of ['Anfrage schreiben', 'Heft drucken']) {
    await abschnitt.getByRole('button', { name: knopf }).click();
    await expect(abschnitt.getByRole('status')).toHaveText('Bitte wählen Sie mindestens ein Ding.');
    await expect(abschnitt.getByRole('status')).toBeInViewport();
    await expect(abschnitt.getByRole('checkbox', { name: 'Brunnen' })).toBeFocused();
  }
});

test('Heft und Arbeitsblatt drucken jedes für sich', async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => {
      document.documentElement.dataset.gedruckt = document.body.dataset.druckt ?? 'arbeitsblatt';
    };
  });
  await page.goto('/moschee-entdecken');
  const html = page.locator('html');
  const abschnitt = page.getByRole('region', { name: 'Stellen Sie Ihre Führung zusammen' });
  await abschnitt.getByRole('button', { name: 'Heft drucken' }).click();
  await expect(html).toHaveAttribute('data-gedruckt', 'besuchsheft');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.besuchsheft-ding')).toHaveCount(3);
  await expect(page.locator('.besuchsheft-ding').first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden();

  // Nach dem Drucken gilt wieder das Arbeitsblatt, auch für Strg+P
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await abschnitt.getByRole('button', { name: 'Arbeitsblatt mit zwölf Rätseln' }).click();
  await expect(html).toHaveAttribute('data-gedruckt', 'arbeitsblatt');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.besuchsheft')).toBeHidden();
  await expect(page.getByText('Schreib die Nummer aus dem Bild in den Stern.', { exact: false })).toBeVisible();
});

test.describe('ohne JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('statt der Auswahl steht der Weg zur Anmeldung da', async ({ page }) => {
    await page.goto('/moschee-entdecken');
    const abschnitt = page.getByRole('region', { name: 'Stellen Sie Ihre Führung zusammen' });
    await expect(abschnitt.locator('form')).toBeHidden();
    await expect(abschnitt.getByRole('link', { name: 'Besuch vereinbaren' })).toHaveAttribute('href', '/kontakt#kontakt-besuch');
  });
});
