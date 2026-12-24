import { randomBytes } from 'node:crypto';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { angemeldetesKonto } from './hilfen/konto';

/**
 * Mithelfen (Dienstwand, Schalter `ehrenamt`: `FUNKTION_EHRENAMT=an`, LIESMICH.md 2): Ein Dienst mit einem Platz entsteht in der
 * Verwaltung → auf /veranstaltungen hängt sein Umriss, ohne den eingetragenen Titel → in „Mein Bereich“ zusagen, neu laden, absagen →
 * dasselbe ohne Skript → Dienst wieder löschen. Nur Desktop (Anmelde-Ratenlimit).
 */
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Abläufe mit Konto nur einmal je Lauf');
  await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

/** Kalendertag in Berlin, `n` Tage ab heute */
const tag = (n: number) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date(Date.now() + n * 86_400_000));
const stueck = (page: Page, titel: string) => page.locator('main li').filter({ visible: true, hasText: titel });

test('zusagen und absagen an der Dienstwand, mit und ohne Skript', async ({ page, browser }) => {
  test.setTimeout(120_000);
  await angemeldetesKonto(page, 'redaktion');
  const titel = `Testdienst ${randomBytes(3).toString('hex')}`;
  const main = page.locator('main').filter({ visible: true });

  await page.goto('/verwaltung/ehrenamt/neu');
  await main.getByText('Handwerk', { exact: true }).filter({ visible: true }).click();
  await main.getByLabel(/^Titel \(Pflichtfeld\)/).fill(titel);
  await main.getByLabel(/^Tag/).fill(tag(2));
  await main.getByLabel(/^Von/).fill('10:00');
  await main.getByLabel(/^Bis \(/).fill('11:00');
  await main.getByLabel(/^So viele werden/).fill('1');
  await main.getByRole('button', { name: 'Dienst anlegen', exact: true }).click();
  await expect(page).toHaveURL(/\/verwaltung\/ehrenamt\?angelegt=1$/);

  // Öffentlich: Zeichen, festes Wort und Zahl, nie der Titel
  await page.goto('/veranstaltungen');
  const wand = page.getByRole('region', { name: /^Mithelfen/ });
  await expect(wand.getByRole('listitem').filter({ hasText: 'Handwerk' })).toContainText(/Plätze? frei|Platz frei/);
  await expect(wand.getByRole('link', { name: 'Ich mache mit' })).toHaveAttribute('href', /\/anmelden\?weiter=%2Fmein-bereich%2Fehrenamt$/);
  expect(await page.content()).not.toContain(titel);

  // Zusagen: Farbe, Stern und Satz; nach dem Neuladen noch da
  await page.goto('/mein-bereich/ehrenamt');
  await expect(main.getByRole('heading', { level: 1, name: 'Mithelfen' })).toBeVisible();
  const dienst = stueck(page, titel);
  await expect(dienst.getByRole('status').first()).toHaveText('1 Platz frei');
  await expect(dienst.locator('[data-voll]')).toHaveCount(0);
  await dienst.getByRole('button', { name: new RegExp(`^Ich mache mit: ${titel}`) }).click();
  await expect(dienst.getByRole('status').first()).toHaveText('Sie sind dabei');
  await expect(dienst.locator('[data-voll]')).toHaveCount(1);
  await expect(dienst.getByText('Sie', { exact: true })).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  await page.reload();
  await expect(dienst.getByRole('status').first()).toHaveText('Sie sind dabei');

  // Absagen: Der Platz ist wieder leer, ein Satz bestätigt es
  await dienst.getByRole('button', { name: new RegExp(`^Doch nicht: ${titel}`) }).click();
  await expect(dienst.getByText('Sie sind nicht mehr eingetragen.')).toBeVisible();
  await expect(dienst.getByRole('status').first()).toHaveText('1 Platz frei');

  // Ohne Skript: dasselbe Formular, dieselbe Wand
  const ohneSkript = await browser.newContext({ javaScriptEnabled: false, storageState: await page.context().storageState() });
  const seite = await ohneSkript.newPage();
  await seite.goto('/mein-bereich/ehrenamt');
  await stueck(seite, titel)
    .getByRole('button', { name: /^Ich mache mit/ })
    .click();
  await expect(stueck(seite, titel).getByRole('status').first()).toHaveText('Sie sind dabei');
  await stueck(seite, titel)
    .getByRole('button', { name: /^Doch nicht/ })
    .click();
  await expect(stueck(seite, titel).getByRole('status').first()).toHaveText('1 Platz frei');
  await ohneSkript.close();

  // Aufräumen: auf Entwurf stellen und löschen
  await page.goto('/verwaltung/ehrenamt');
  await main.getByRole('link', { name: new RegExp(titel) }).click();
  await main.getByText('Erst als Entwurf').filter({ visible: true }).click();
  await main.getByRole('button', { name: 'Speichern', exact: true }).click();
  await main.getByRole('button', { name: /löschen$/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Ja, löschen' }).click();
  await expect(page).toHaveURL(/\/verwaltung\/ehrenamt\?geloescht=1$/);
});
