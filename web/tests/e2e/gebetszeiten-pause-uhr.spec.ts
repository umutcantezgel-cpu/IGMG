import { expect, test } from '@playwright/test';

/** Welle 24: die 52 Freitage in der eigenen Mittagspause und der Abgleich der Uhr (nur auf Wunsch, ADR 0055). */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

test('Freitage im Jahresbild: Pause mit den Griffen ändern, der Satz zählt mit, das Blatt nennt die Zeiträume', async ({ page }) => {
  await page.goto('/gebetszeiten');
  const bild = page.getByRole('region', { name: 'Das Jahr als ein Bild' });
  await bild.scrollIntoViewIfNeeded();
  const marke = bild.getByRole('button', { name: 'Freitage' });
  // Das Programm des Bilds lädt erst beim Hinrollen
  await expect(async () => {
    if ((await marke.getAttribute('aria-pressed')) !== 'true') await marke.click();
    await expect(marke).toHaveAttribute('aria-pressed', 'true', { timeout: 1_000 });
  }).toPass();

  const beginn = bild.getByRole('slider', { name: 'Beginn der Pause' });
  const ende = bild.getByRole('slider', { name: 'Ende der Pause' });
  await expect(beginn).toHaveAttribute('aria-valuetext', '12:00');
  await beginn.press('Home');
  await ende.press('End');
  await expect(bild.getByText(/An (\d+) von \1 Freitagen beginnt/).first()).toBeVisible();
  // Die Griffe kommen sich nie näher als eine Viertelstunde
  await ende.press('Home');
  await expect(beginn).toHaveAttribute('aria-valuetext', '11:30');
  await expect(ende).toHaveAttribute('aria-valuetext', '11:45');
  await expect(bild.getByText(/An 0 von \d+ Freitagen beginnt/).first()).toBeVisible();

  await bild.getByRole('button', { name: 'Weg fünf Minuten länger' }).click();
  await expect(bild.getByText('5 Min.', { exact: true })).toBeVisible();
  // Gemerkt nur auf diesem Gerät
  expect(await page.evaluate(() => localStorage.getItem('igmg-freitagspause'))).toBe('{"von":690,"bis":705,"weg":5}');
  await expect(page.locator('.gespraechsblatt tbody tr').first()).toContainText('202');

  await bild.getByRole('button', { name: 'Heute' }).click();
  await expect(bild.getByRole('slider', { name: 'Tag im Jahr' })).toBeVisible();
});

test('Geht Ihre Uhr richtig? Erst beim Aufklappen wird gefragt, ein falsch gehendes Gerät wird genannt', async ({ page }) => {
  await page.addInitScript(() => {
    const echt = Date.now.bind(Date);
    Date.now = () => echt() - 180_000;
  });
  let fragen = 0;
  page.on('request', (r) => void (r.url().endsWith('/api/zeit') && fragen++));
  await page.goto('/gebetszeiten');
  const frage = page.locator('details').filter({ hasText: 'Geht Ihre Uhr richtig?' });
  await frage.scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(fragen).toBe(0);
  await frage.locator('summary').click();
  await expect(frage.getByRole('status')).toContainText('Ihr Gerät geht 3 Minuten nach.');
  expect(fragen).toBe(3);
  expect((await page.request.get('/api/zeit')).headers()['cache-control']).toContain('no-store');
});
