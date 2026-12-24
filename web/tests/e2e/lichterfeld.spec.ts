import { AxeBuilder } from '@axe-core/playwright';
import { expect as basisExpect, test } from '@playwright/test';
import texte from '../../messages/bereiche/unterricht.json';
import { beispielkonten, leitungAnmelden } from './hilfen/gemeinde';
import { istVorfuehrung, testzugang } from './hilfen/vorfuehrung';

const expect = basisExpect.configure({ timeout: 15_000 });
const e = texte.de.unterricht.anwesenheit.erfassen;

/**
 * Lichterfeld (Welle 26): Am Telefon tippt die Lehrkraft an, wer nicht da ist; nur diese Kinder stehen darunter mit den genaueren
 * Angaben. Einmal gespeichert, steht nach dem Neuladen derselbe Stand. Läuft mit eigenen Beispielkonten, in der Vorführung mit dem
 * Testzugang der Lehrkraft; am Ende ist alles wieder wie vorher.
 */
test('Zwei Kinder antippen, eines entschuldigen, speichern: Nach dem Neuladen stimmt der Stand', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'desktop', 'Abläufe mit Anmeldung nur einmal je Lauf');
  test.skip((await request.get('/mein-bereich/kinder', { maxRedirects: 0 })).status() === 404, 'Funktion „lernplattform“ ist aus');
  test.setTimeout(180_000);
  if (await istVorfuehrung(page)) await testzugang(page, 'lehrkraft');
  else await leitungAnmelden(page, beispielkonten().lehrkraft);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mein-bereich/unterricht');
  await page.locator('a[href*="/anwesenheit/"]').filter({ visible: true }).first().click();
  await expect(page.getByRole('heading', { level: 2, name: e.titel })).toBeVisible();

  const stern = (name: string) => page.getByRole('button', { name: new RegExp(`^${name} .*: ${e.status.anwesend}$`) });
  const kind = (name: string) => page.getByRole('group', { name: new RegExp(`^${name} `) });
  const wahl = (name: string, status: string) => kind(name).getByRole('radio', { name: status, exact: true });
  const speichern = async () => {
    await page.getByRole('button', { name: e.speichern }).click();
    await expect(page.getByRole('status').filter({ hasText: e.gespeichert })).toBeVisible();
  };

  // Ausgangslage: zwei leuchten, die Abmeldung der Eltern ist schon dunkel und steht darunter
  for (const name of ['Emre', 'Yunus']) if ((await stern(name).getAttribute('aria-pressed')) === 'false') await stern(name).click();
  await expect(stern('Emre')).toHaveAttribute('aria-pressed', 'true');
  await expect(kind('Emre')).toBeHidden();
  await expect(stern('Zeynep')).toHaveAttribute('aria-pressed', 'false');
  await expect(wahl('Zeynep', e.status.entschuldigt)).toBeChecked();

  // Der Balken klebt unten: Er rührt sich nicht, wenn darüber eine Zeile dazukommt. Erst den Seitenwechsel abwarten, sonst rollt
  // Playwright dem Stern hinterher und misst seinen eigenen Weg
  await stern('Emre').click({ trial: true });
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  const lagen = page.locator('.anwesenheit-balken').evaluate(async (balken) => {
    const unten: number[] = [];
    for (const ende = performance.now() + 700; performance.now() < ende; await new Promise(requestAnimationFrame))
      unten.push(balken.getBoundingClientRect().bottom);
    return { weg: Math.max(...unten) - Math.min(...unten), gerollt: scrollY };
  });
  await stern('Emre').click();
  await expect(kind('Emre')).toBeVisible();
  expect(await lagen).toEqual({ weg: 0, gerollt: 0 });
  await stern('Yunus').click();
  await expect(wahl('Emre', e.status.fehlt)).toBeChecked();
  await expect(page.getByText(e.zaehler.replace('{anwesend}', '0').replace('{gesamt}', '3'))).toBeVisible();
  await kind('Yunus').getByText(e.status.entschuldigt, { exact: true }).click();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  await speichern();

  await page.reload();
  await expect(wahl('Emre', e.status.fehlt)).toBeChecked();
  await expect(wahl('Yunus', e.status.entschuldigt)).toBeChecked();
  await expect(wahl('Zeynep', e.status.entschuldigt)).toBeChecked();

  // Doch da: Die Zeile geht, der Fokus steht auf dem Stern. „Alle Kinder zeigen“ holt jede Zeile zurück
  await wahl('Emre', e.status.anwesend).press('Space');
  await expect(kind('Emre')).toBeHidden();
  await expect(stern('Emre')).toBeFocused();
  await page.getByRole('button', { name: e.alleZeigen }).click();
  await expect(wahl('Emre', e.status.anwesend)).toBeChecked();
  await stern('Yunus').click();
  await speichern();
});
