import { randomBytes } from 'node:crypto';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { inTagen } from './hilfen/datum';
import { angemeldetesKonto } from './hilfen/konto';

/**
 * Verwaltung › Ehrenamt (Dienstwand, Schalter `ehrenamt`: `FUNKTION_EHRENAMT=an`, LIESMICH.md 2). Leer absenden → Reihe über
 * Mitternacht mit Vorschau → als Entwurf anlegen → ändern (einer, alle folgenden) → fällt aus und findet doch statt → löschen.
 * Nur Desktop (Anmelde-Ratenlimit). `filter({ visible: true })`: Next hält verlassene Seiten verborgen im Dokument.
 */
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Verwaltungsabläufe nur einmal je Lauf');
  await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

/** Kalendertag in Berlin, `n` Tage ab heute */
const tag = (n: number) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date(Date.now() + n * 86_400_000));

test('Reihe von Diensten anlegen, ändern, ausfallen lassen und löschen', async ({ page }) => {
  test.setTimeout(120_000); // Konto anlegen + ganzer Ablauf
  await angemeldetesKonto(page, 'redaktion');
  const titel = `Testdienst ${randomBytes(3).toString('hex')}`;
  const main = page.locator('main').filter({ visible: true });
  const feld = (name: RegExp) => main.getByLabel(name).filter({ visible: true });
  const wahl = (text: string) => main.getByText(text, { exact: true }).filter({ visible: true });
  const knopf = (name: string) => main.getByRole('button', { name, exact: true });

  await page.goto('/verwaltung/ehrenamt');
  await expect(main.getByRole('heading', { level: 1, name: 'Ehrenamt' })).toBeVisible();
  await main.getByRole('link', { name: 'Dienst anlegen' }).click();
  await expect(main.getByRole('heading', { level: 1, name: 'Neuer Dienst' })).toBeVisible();

  // Leer absenden: Zusammenfassung mit Sprung zu den Feldern
  await knopf('Dienst anlegen').click();
  await expect(main.getByRole('alert').filter({ hasText: 'Bitte prüfen Sie diese Angaben.' })).toBeVisible();
  await expect(feld(/^Titel \(Pflichtfeld\)/)).toHaveAttribute('aria-invalid', 'true');
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);

  // Vier Dienste, jede Woche, über Mitternacht; drei haben mündlich zugesagt
  // Das Wort des Bildes steht als Titel da, bis jemand selbst schreibt
  await wahl('Putzen').click();
  await expect(feld(/^Titel \(Pflichtfeld\)/)).toHaveValue('Putzen');
  await feld(/^Titel \(Pflichtfeld\)/).fill(titel);
  await wahl('Handwerk').click();
  await wahl('Putzen').click();
  await expect(feld(/^Titel \(Pflichtfeld\)/)).toHaveValue(titel);
  await feld(/^Tag/).fill(tag(3));
  await feld(/^Von/).fill('23:00');
  await feld(/^Bis \(/).fill('00:30');
  await expect(wahl('Endet am nächsten Tag.')).toBeVisible();
  await wahl('Jede Woche').click();
  await feld(/^Bis einschließlich/).fill(tag(24));
  await feld(/^So viele werden/).fill('8');
  await feld(/^Davon schon/).fill('3');
  await expect(main.getByText(/^Das ergibt 4 Dienste, der letzte am /).filter({ visible: true })).toBeVisible();
  await main.getByText('Erst als Entwurf').filter({ visible: true }).click();
  await knopf('4 Dienste anlegen').click();
  await expect(page).toHaveURL(/\/verwaltung\/ehrenamt\?angelegt=4&neu=[0-9a-f-]{36}$/);
  await expect(main.getByText('4 Dienste sind angelegt.')).toBeInViewport();
  // Die Meldung nennt den ersten und führt zu seiner Zeile
  await expect(main.getByRole('status').filter({ hasText: `Der erste: ${titel}` })).toBeVisible();
  await main.getByRole('link', { name: 'Zur Zeile', exact: true }).click();
  await expect(main.locator('li:target')).toContainText(titel);
  await expect(main.locator('li:target')).toBeInViewport();

  // Weniger Plätze als mündliche Zusagen geht nicht; der Tag einer ganzen Reihe bleibt
  await main
    .getByRole('link', { name: new RegExp(titel) })
    .first()
    .click();
  await expect(main.getByRole('heading', { level: 1, name: new RegExp(titel) })).toBeVisible();
  await feld(/^So viele werden/).fill('2');
  await knopf('Speichern').click();
  await expect(main.getByText('Das sind mehr, als gebraucht werden.').filter({ visible: true }).first()).toBeVisible();
  await feld(/^So viele werden/).fill('6');
  await main.getByText('Dieser und alle 3 folgenden').filter({ visible: true }).click();
  await feld(/^Tag/).fill(tag(4));
  await knopf('Speichern').click();
  await expect(main.getByText('Den Tag können Sie nur bei einem einzelnen Dienst ändern.').filter({ visible: true }).first()).toBeVisible();
  await feld(/^Tag/).fill(tag(3));
  await main.getByText('Gleich zeigen').filter({ visible: true }).click();
  await knopf('Speichern').click();
  await expect(main.getByText('Gespeichert.').filter({ visible: true })).toBeVisible();

  // Fällt aus und findet doch statt: Der Dienst bleibt stehen
  await knopf('Auch alle folgenden').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Ja, fällt aus' }).click();
  await expect(main.getByRole('heading', { level: 2, name: 'Fällt aus', exact: true })).toBeVisible();
  await knopf('Alle folgenden finden doch statt').click();
  await expect(knopf('Dieser Dienst fällt aus')).toBeVisible();

  // Zurück auf Entwurf, dann löschen
  await main.getByText('Erst als Entwurf').filter({ visible: true }).click();
  await main.locator('[name=umfang][value=folgende]').filter({ visible: true }).check({ force: true });
  await knopf('Speichern').click();
  await knopf('Auch alle folgenden löschen').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Ja, löschen' }).click();
  await expect(page).toHaveURL(/\/verwaltung\/ehrenamt\?geloescht=4$/);
  await expect(main.getByText('4 Entwürfe sind gelöscht.')).toBeInViewport();
  await expect(main.getByText(titel).filter({ visible: true })).toHaveCount(0);
});

test('Tafel decken: vom Termin zum Tisch, speichern, in der Liste sehen', async ({ page }) => {
  test.setTimeout(120_000);
  await angemeldetesKonto(page, 'redaktion');
  const titel = `Testessen ${randomBytes(3).toString('hex')}`;
  const main = page.locator('main').filter({ visible: true });
  const knopf = (name: string | RegExp) => main.getByRole('button', { name, exact: true });

  await page.goto('/verwaltung/veranstaltungen/neu');
  await main.getByLabel('Titel (Pflichtfeld)', { exact: true }).fill(titel);
  await main.getByLabel('Datum (Pflichtfeld)', { exact: true }).fill(inTagen(5));
  await main.getByLabel('Startzeit (Pflichtfeld)', { exact: true }).fill('11:00');
  await main.getByLabel('Ort', { exact: true }).fill('Testraum');
  await main.getByRole('radio', { name: 'Auf der Website', exact: true }).check();
  await knopf('Erstellen').click();
  await expect(page).toHaveURL(/\/verwaltung\/veranstaltungen\/[0-9a-f-]{36}\?angelegt=1$/);
  await main.getByRole('link', { name: 'Gemeinsames Essen? Tafel decken' }).click();

  // Leerer Tisch → Vorschlag → ein Teller Suppe dazu, einer davon mündlich zugesagt
  await expect(main.getByRole('heading', { level: 1, name: titel })).toBeVisible();
  await knopf(/^Frühstück/).click();
  await expect(main.getByRole('heading', { level: 2, name: '16 Teller, alle noch frei' })).toBeVisible();
  await knopf('Suppe: ein Teller mehr').click();
  await main.getByLabel('Suppe: Mündlich zugesagt').fill('1');
  await expect(main.getByRole('heading', { level: 2, name: '17 Teller, 16 noch frei' })).toBeVisible();
  await knopf('Suppe: ein Teller weniger').click();
  await expect(main.getByText('1 Teller ist schon vergeben. Weniger geht nicht.')).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  await knopf('Speichern').click();
  await expect(main.getByText(/^Gespeichert, /).filter({ visible: true })).toBeVisible();

  await page.goto('/verwaltung/ehrenamt');
  const zeile = main.getByRole('listitem').filter({ hasText: `Tafel: ${titel}` });
  await expect(zeile).toContainText('1 von 17 Tellern vergeben');
  await zeile.getByRole('link').first().click();
  await expect(main.getByLabel('Suppe, Teller')).toHaveValue('1');
  await knopf('Tafel fällt aus').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Ja, fällt aus' }).click();
  await expect(knopf('Findet doch statt')).toBeVisible();
});

test('ohne das Recht gibt es keinen Weg zu den Diensten', async ({ page }) => {
  await angemeldetesKonto(page, 'bildung');
  await expect(page.getByRole('link', { name: 'Ehrenamt', exact: true })).toHaveCount(0);
  await page.goto('/verwaltung/ehrenamt');
  await expect(page.getByRole('heading', { level: 1, name: 'Ehrenamt' })).toHaveCount(0);
});
