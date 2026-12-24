import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';
import formulare from '../../messages/bereiche/formulare.json';
import korankurse from '../../messages/bereiche/korankurse.json';
import bereich from '../../messages/bereiche/voranmeldung.json';
import { ALTCHA_MS } from './hilfen/altcha';
import { angemeldetesKonto } from './hilfen/konto';
import { auftritteFertig } from './hilfen/ruhe';

/**
 * B01/B05 (Z-05, Z-08, K-07, K-11): Schüler-Voranmeldung im FormWizard – Schritte vom Server (E-028):
 * Fehler-Zusammenfassung mit Fokus und Sprungverweis, Eingabetaste geht weiter, Zurück behält Eingaben,
 * ALTCHA nur im letzten Schritt, Erfolgsansicht, Bestätigung an Elternteil 1 und Benachrichtigung (Mailpit).
 * Digitales Anmeldeformular (ADR 0054): Mit Schalter `anmeldung_beitrag` (Bau und Server mit
 * FUNKTION_ANMELDUNG_BEITRAG=an; im Produktionsbau sonst aus) sechs Schritte – Gesundheit (freiwillig, eigene
 * Einwilligung), Beitrag (Bankverbindung, SEPA-Mandat), Einverständnis zur Anmeldung. Der Test erkennt den Weg an
 * „Schritt 1 von 6“ und prüft dann zusätzlich die IBAN-Prüfung im Browser-Ablauf.
 */
const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:8025';
const v = bereich.de.voranmeldung;
const fw = formulare.de.formulare;

async function mailAn(an: string, betreff: RegExp) {
  await expect(async () => {
    const r = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${an}"`)}`);
    const treffer = ((await r.json()) as { messages?: { Subject: string }[] }).messages ?? [];
    expect(treffer.some((m) => betreff.test(m.Subject))).toBe(true);
  }).toPass({ timeout: 20_000, intervals: [500, 1000, 2000] });
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Formular- und Verwaltungsabläufe nur einmal je Lauf');
  await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

test('Voranmeldung Schritt für Schritt bis zur Bestätigung (vier Schritte, mit Beitrag sechs)', async ({ page }) => {
  test.setTimeout(150_000);
  const konsole: string[] = [];
  const vorabruf = (url: string) => url.includes('_rsc=');
  page.on('console', (m) => m.type() === 'error' && !vorabruf(m.location().url) && konsole.push(m.text()));
  const { email: verwaltung } = await angemeldetesKonto(page);
  const eltern = `testperson.${randomBytes(4).toString('hex')}@example.test`;

  await page.goto('/bildung/voranmeldung');
  await expect(page.getByRole('heading', { level: 1, name: v.titel })).toBeVisible();
  const form = page.locator('main form');
  const beitrag = (await page.getByText('Schritt 1 von 6:', { exact: false }).count()) > 0;
  const anzahl = beitrag ? 6 : 4;
  const zeile = (nr: number, titel: string) => page.getByText(`Schritt ${nr} von ${anzahl}: ${titel}`, { exact: true });
  await expect(zeile(1, v.schritt.kind)).toBeVisible();
  await expect(form.getByRole('button', { name: fw.wizard.zurueck })).toHaveCount(0);

  // Schritt 1 leer → Zusammenfassung mit Fokus, Fehler am Feld, Sprungverweis
  await form.getByRole('button', { name: fw.wizard.weiter }).click();
  const zusammenfassung = page.getByRole('alert').filter({ hasText: fw.fehler.pruefen });
  await expect(zusammenfassung).toBeFocused();
  await expect(form.getByLabel(new RegExp(`^${v.feld.vorname}`))).toHaveAttribute('aria-invalid', 'true');
  await expect(zusammenfassung.getByRole('link')).toHaveCount(5);
  await zusammenfassung.getByRole('link', { name: new RegExp(`^${v.feld.vorname}`) }).click();
  await expect(form.getByLabel(new RegExp(`^${v.feld.vorname}`))).toBeFocused();
  await auftritteFertig(page);
  const axe = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(axe.violations.map((x) => `${x.id}: ${x.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);

  // Schritt 1 ausfüllen, Eingabetaste → Schritt 2 (unsichtbarer „Weiter“-Knopf zuerst im Formular)
  // Mit Beitrag: Klassennamen wie auf dem Papierformular, Monatsbeitrag als Marke
  const klasse = beitrag ? v.beitrag.klasse.vorbereitung : v.klasse.vorbereitung;
  await form.getByRole('radio', { name: new RegExp(`^${klasse.replace(/[()]/g, '.')}`) }).check();
  await form.getByRole('radio', { name: v.feld.weiblich }).check();
  await form.getByLabel(new RegExp(`^${v.feld.vorname}`)).fill('Testkind');
  await form.getByLabel(new RegExp(`^${v.feld.geburtsdatum}`)).fill('2018-05-04');
  await form.getByLabel(new RegExp(`^${v.feld.nachname}`)).fill('Zwei');
  await form.getByLabel(new RegExp(`^${v.feld.nachname}`)).press('Enter');
  await expect(zeile(2, v.schritt.adresse)).toBeFocused();
  await expect(page.getByRole('alert').filter({ hasText: fw.fehler.pruefen })).toHaveCount(0);

  // Schritt 2 → Zurück: Werte aus Schritt 1 und 2 bleiben erhalten
  await form.getByLabel(new RegExp(`^${v.feld.strasse}`)).fill('Teststraße 2');
  await form.getByLabel(new RegExp(`^${v.feld.plz}`)).fill('12345');
  await form.getByLabel(new RegExp(`^${v.feld.ort}`)).fill('Testort');
  await form.getByRole('button', { name: fw.wizard.zurueck }).click();
  await expect(zeile(1, v.schritt.kind)).toBeFocused();
  await expect(form.getByLabel(new RegExp(`^${v.feld.vorname}`))).toHaveValue('Testkind');
  await expect(form.getByRole('radio', { name: v.feld.weiblich })).toBeChecked();
  await form.getByRole('button', { name: fw.wizard.weiter }).click();
  await expect(form.getByLabel(new RegExp(`^${v.feld.strasse}`))).toHaveValue('Teststraße 2');
  await form.getByRole('button', { name: fw.wizard.weiter }).click();

  // Schritt 3: Elternteil 1 Pflicht, Elternteil 2 freiwillig; Rolle vorbelegt (Mutter / Vater)
  await expect(zeile(3, v.schritt.eltern)).toBeFocused();
  const gruppe1 = form.getByRole('group', { name: v.gruppe.eltern1 });
  await expect(gruppe1.getByRole('radio', { name: v.rolle.mutter, exact: true })).toBeChecked();
  await expect(form.getByRole('group', { name: v.gruppe.eltern2 }).getByRole('radio', { name: v.rolle.vater, exact: true })).toBeChecked();
  await gruppe1.getByLabel(new RegExp(`^${v.feld.elternName}`)).fill('Testperson Sechs');
  await gruppe1.getByLabel(new RegExp(`^${v.feld.elternTelefon}`)).fill('+49 000 000000');
  await gruppe1.getByLabel(new RegExp(`^${v.feld.elternEmail}`)).fill(eltern);
  await form.getByRole('button', { name: fw.wizard.weiter }).click();

  if (beitrag) {
    // Schritt 4: Gesundheit freiwillig – leer weiter; die Einwilligung ist nicht vorangekreuzt
    await expect(zeile(4, v.schritt.gesundheit)).toBeFocused();
    await expect(form.getByRole('checkbox', { name: new RegExp(`^${v.einwilligung.gesundheit.slice(0, 30)}`) })).not.toBeChecked();
    await form.getByRole('button', { name: fw.wizard.weiter }).click();

    // Schritt 5: Beitrag – IBAN mit falscher Prüfziffer wird abgelehnt, Beispiel-IBAN mit Leerzeichen angenommen
    await expect(zeile(5, v.schritt.beitrag)).toBeFocused();
    await form.getByLabel(new RegExp(`^${v.feld.kontoinhaber}`)).fill('Testperson Sechs');
    await form.getByLabel(new RegExp(`^${v.feld.bank}`)).fill('Testbank');
    const iban = form.getByLabel(new RegExp(`^${v.feld.iban}`));
    await iban.fill('DE03 1203 0000 0000 2020 51');
    await form.getByRole('checkbox', { name: new RegExp(`^${v.einwilligung.sepa.slice(0, 30)}`) }).check();
    await form.getByRole('button', { name: fw.wizard.weiter }).click();
    await expect(page.getByRole('alert').filter({ hasText: fw.fehler.pruefen })).toBeFocused();
    await expect(iban).toHaveAttribute('aria-invalid', 'true');
    await iban.fill('DE02 1203 0000 0000 2020 51');
    await form.getByRole('button', { name: fw.wizard.weiter }).click();
  }

  // Letzter Schritt: Einwilligungen, ALTCHA erst hier, Absenden
  await expect(zeile(anzahl, v.schritt.einwilligungen)).toBeFocused();
  await form.getByLabel(new RegExp(`^${v.feld.ausgefuelltVon}`)).fill('Testperson Sechs');
  // Angabenblatt: „Ändern“ öffnet den Schritt, „Weiter zum Blatt“ führt zurück an dieselbe Stelle; alles andere bleibt
  const blatt = form.getByRole('region', { name: v.blatt.titel });
  await expect(blatt).toContainText('Testkind Zwei');
  if (beitrag) await expect(blatt).not.toContainText('1203');
  await blatt.getByRole('button', { name: new RegExp(`^${v.blatt.aendern}\\s*: ${v.schritt.adresse}$`) }).click();
  await expect(zeile(2, v.schritt.adresse)).toBeFocused();
  await form.getByLabel(new RegExp(`^${v.feld.strasse}`)).fill('Teststraße 27');
  await form.getByRole('button', { name: fw.wizard.zumBlatt }).click();
  await expect(blatt.getByRole('region', { name: v.schritt.adresse })).toBeFocused();
  await expect(blatt).toContainText('Teststraße 27');
  await expect(form.getByLabel(new RegExp(`^${v.feld.ausgefuelltVon}`))).toHaveValue('Testperson Sechs');
  await form.getByRole('checkbox', { name: new RegExp(`^${v.einwilligung.kontakt}`) }).check();
  await form.getByRole('checkbox', { name: new RegExp(`^${v.einwilligung.datenschutz.slice(0, 30)}`) }).check();
  if (beitrag) await form.getByRole('checkbox', { name: new RegExp(`^${v.einwilligung.anmeldung.slice(0, 30)}`) }).check();
  await expect(form.locator('input[name="altcha"]')).not.toHaveValue('', { timeout: ALTCHA_MS });
  await form.getByRole('button', { name: v.absenden }).click();

  const erfolg = page.getByRole('status').filter({ hasText: v.erfolg.titel });
  await expect(erfolg).toBeFocused();
  await expect(erfolg.getByRole('link', { name: v.erfolg.korankurse })).toHaveAttribute('href', '/bildung/korankurse');
  await mailAn(eltern, /^Ihre Voranmeldung an die IGMG Wetzlar$/);
  await mailAn(verwaltung, /^Neuer Eingang: Voranmeldung$/);

  // Geschwisterkind (Welle 20): Adresse, Eltern und Konto sind da, das Kind ist leer; das Siegel folgt dem Geburtsdatum
  await erfolg.getByRole('button', { name: v.geschwisterkind.anmelden }).click();
  await expect(zeile(1, v.schritt.kind)).toBeFocused();
  await expect(form.getByLabel(new RegExp(`^${v.feld.vorname}`))).toHaveValue('');
  await form.getByLabel(new RegExp(`^${v.feld.vorname}`)).fill('Testkind');
  await form.getByLabel(new RegExp(`^${v.feld.nachname}`)).fill('Drei');
  const geburt = form.getByLabel(new RegExp(`^${v.feld.geburtsdatum}`));
  await geburt.fill(`${new Date().getFullYear() - 12}-01-01`);
  await expect(form.getByRole('radio', { name: /passt zu 1[12] Jahren/ })).toHaveValue('grundkurs');
  await geburt.fill('');
  await expect(form.getByRole('radio', { name: /passt zu/ })).toHaveCount(0);
  await geburt.fill('2018-05-04');
  await form.getByRole('radio', { name: v.feld.maennlich }).check();
  await form.getByRole('radio', { name: new RegExp(`^${klasse.replace(/[()]/g, '.')}`) }).check();
  await form.getByRole('button', { name: fw.wizard.weiter }).click();
  if (beitrag) {
    await expect(zeile(4, v.schritt.gesundheit)).toBeFocused();
    await form.getByRole('button', { name: fw.wizard.weiter }).click();
  }
  await expect(zeile(anzahl, v.schritt.einwilligungen)).toBeFocused();
  await expect(blatt).toContainText('Teststraße 27');
  await expect(form.getByRole('checkbox', { checked: true }).and(form.locator('[name^="einwilligung"]'))).toHaveCount(0);

  // Dankesseite verlassen und zurück: Es liegt das leere Formular da, nicht Adresse, Eltern und Konto der Familie
  await form.getByLabel(new RegExp(`^${v.feld.ausgefuelltVon}`)).fill('Testperson Sechs');
  await form.getByRole('checkbox', { name: new RegExp(`^${v.einwilligung.kontakt}`) }).check();
  await form.getByRole('checkbox', { name: new RegExp(`^${v.einwilligung.datenschutz.slice(0, 30)}`) }).check();
  // Der Schritt „Beitrag“ entfällt beim Geschwisterkind, sein Mandat wird deshalb hier neu erteilt
  if (beitrag)
    for (const text of [v.einwilligung.anmeldung, v.einwilligung.sepa])
      await form.getByRole('checkbox', { name: new RegExp(`^${text.slice(0, 30)}`) }).check();
  await expect(form.locator('input[name="altcha"]')).not.toHaveValue('', { timeout: ALTCHA_MS });
  await form.getByRole('button', { name: v.absenden }).click();
  await expect(erfolg).toBeFocused();
  await erfolg.getByRole('link', { name: v.erfolg.korankurse }).click();
  await expect(page).toHaveURL(/\/bildung\/korankurse$/);
  // Genau dieselbe Adresse: Nur dann zeigt Next die aufgehobene Seite wieder
  await page.locator('[data-weiter]').locator('visible=true').getByRole('link').and(page.locator('[href="/bildung/voranmeldung"]')).click();
  await expect(page).toHaveURL(/\/bildung\/voranmeldung$/);
  await expect(zeile(1, v.schritt.kind)).toBeVisible();
  await expect(erfolg).toHaveCount(0);
  await expect(form.locator('[name="strasse"]')).toHaveValue('');
  expect(konsole).toEqual([]);
});

test('Von der Klassentür: die Klasse ist gewählt und steht im Kopf; eine andere Wahl wechselt die Tür', async ({ page }) => {
  await page.goto('/bildung/korankurse');
  const alter = korankurse.de.korankurse.alter;
  await page.getByRole('link', { name: alter.voranmelden, exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/bildung\/voranmeldung\?klasse=vorbereitung$/);
  const kopf = page.locator('.klassenkopf');
  const name = (klasse: keyof typeof v.beitrag.klasseKurz) => v.beitrag.klasseKurz[klasse].split(' – ')[0];
  await expect(kopf).toContainText(name('vorbereitung'));
  await expect(kopf).toContainText(alter.schild.vorbereitung);
  await expect(page.locator('input[name="klasse"][value="vorbereitung"]')).toBeChecked();
  await page.locator('input[name="klasse"][value="grundkurs"]').check();
  await expect(kopf).toContainText(name('grundkurs'));
  // Ohne Tür in der Adresse bleibt der Einleitungssatz stehen
  await page.goto('/bildung/voranmeldung');
  await expect(page.getByText(v.untertitel, { exact: true })).toBeInViewport();
  await expect(kopf).toHaveCount(0);
});
