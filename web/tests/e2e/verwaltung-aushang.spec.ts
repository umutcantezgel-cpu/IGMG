import { expect, test } from '@playwright/test';
import { angemeldetesKonto } from './hilfen/konto';

/**
 * Verwaltung › Aushänge & Bilder: „Drucken“ ergibt genau ein Blatt mit dem ganzen Plakat, ohne das Band „So geht das“.
 * Nur Desktop (Anmelde-Ratenlimit).
 */
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Verwaltungsabläufe nur einmal je Lauf');
  await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

test('Aushang drucken: ein Blatt, das Plakat ganz darauf', async ({ page }) => {
  await angemeldetesKonto(page, 'redaktion');
  await page.goto('/verwaltung/aushang');
  const plakat = page.locator('[data-druckbild="aushang"]').filter({ visible: true });
  await expect(plakat).toBeVisible();
  await expect(page.locator('[data-hilfeband]').filter({ visible: true })).toHaveCount(1);

  const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1');
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);

  // A4 bei 96 dpi: 794 × 1123 Pixel
  await page.setViewportSize({ width: 794, height: 1123 });
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('[data-hilfeband]').filter({ visible: true })).toHaveCount(0);
  const kasten = await plakat.boundingBox();
  expect(kasten!.x).toBeGreaterThanOrEqual(0);
  expect(kasten!.y).toBeGreaterThanOrEqual(0);
  expect(kasten!.x + kasten!.width).toBeLessThanOrEqual(795);
  expect(kasten!.y + kasten!.height).toBeLessThanOrEqual(1124);
});
