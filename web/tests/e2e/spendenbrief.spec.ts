import { expect, test } from '@playwright/test';

/** „Für unsere Moschee“ am Spendenstein: Ohne hinterlegte Bankverbindung führt der Schlitz zum Kontaktformular, und der Brief ist schon geschrieben. */
test('Die Münze kommt im Brief an, und der Betreff steht schon da', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
  await page.goto('/spenden');
  test.skip((await page.locator('#spenden-bank').count()) > 0, 'Bankverbindung hinterlegt: Der Schlitz führt zu ihr');
  // Der erste Tipp kann vor dem Programm der Seite kommen, dann ist es der gewöhnliche Verweis
  await page.waitForLoadState('networkidle');
  await page.getByRole('list', { name: 'So können Sie geben' }).getByRole('link', { name: 'Für unsere Moschee' }).click();
  await page.waitForURL('**/kontakt#nachricht');
  await expect(page.locator('[name="betreff"]')).toHaveValue('Spende für unsere Moschee');
  await expect(page.locator('[name="nachricht"]')).toHaveValue(/Bitte senden Sie mir die Bankverbindung\./);
  await expect(page.locator('[data-muenze]')).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('igmg-brief'))).toBeNull();
});
