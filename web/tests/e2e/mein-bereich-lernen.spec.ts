import { execFileSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect as basisExpect, test, type Page } from '@playwright/test';
import * as OTPAuth from 'otpauth';
import chatTexte from '../../messages/bereiche/chat-fenster.json';
import kinderTexte from '../../messages/bereiche/kinder.json';
import deTexte from '../../messages/de.json';
import fehlerTexte from '../../messages/bereiche/fehlerseiten.json';
import kontoTexte from '../../messages/bereiche/konto.json';
import meinTexte from '../../messages/bereiche/mein-bereich.json';
import unterrichtTexte from '../../messages/bereiche/unterricht.json';
import { eigeneAbsenderAdresse } from './hilfen/konto';

/** Gegen den Entwicklungsserver kompiliert jede Seite beim ersten Aufruf noch (oft über 5 s) – großzügiger warten. */
const expect = basisExpect.configure({ timeout: 15_000 });

/**
 * Lernplattform in „Mein Bereich“ (Paket O-L02-UI, H-L06): Lehrkraft erfasst die Anwesenheit von „Heute“ auf einem
 * Bildschirm (Abmeldung der Eltern vorbelegt, B-23), Eltern melden ihr Kind ab – unter der strikten Nonce-CSP der
 * Konto-Seiten, mit Gruppenisolation (fremde Gruppe/fremdes Kind → „Seite nicht gefunden“).
 *
 * Voraussetzung: Funktionen `konten` und `lernplattform` an (FUNKTION_KONTEN=an FUNKTION_LERNPLATTFORM=an), sonst werden
 * die Tests übersprungen. Zugänge: `scripts/beispielkonten.ts --praefix <zufall> --json` (Beispielgruppe mit Termin heute
 * und Abmeldung für heute). Gegen einen Entwicklungsserver mit PGlite (ein Prozess) legt man sie vorher an und übergibt
 * die Datei mit E2E_BEISPIELKONTEN=<pfad>; die Lehrkraft dieser Zugänge darf noch keinen zweiten Faktor haben.
 */
const k = kontoTexte.de.konto;
const m = meinTexte.de.meinBereich;
const u = unterrichtTexte.de.unterricht;
const d = kinderTexte.de.kinder;
const c = chatTexte.de.chatFenster;
const kopf = deTexte.kopf;

type Zugaenge = {
  lehrkraft: { email: string; passwort: string };
  eltern: { email: string; passwort: string };
  lernplattform: { gruppeId: string; gruppe: string; kinder: Record<'emre' | 'zeynep' | 'yunus', { id: string; name: string }> };
};

function beispielkonten(): Zugaenge {
  if (process.env.E2E_BEISPIELKONTEN) return JSON.parse(readFileSync(process.env.E2E_BEISPIELKONTEN, 'utf8')) as Zugaenge;
  const ausgabe = execFileSync(
    'pnpm',
    [
      '-s',
      'exec',
      'tsx',
      '--conditions=react-server',
      '--env-file-if-exists=.env',
      'scripts/beispielkonten.ts',
      '--praefix',
      randomBytes(4).toString('hex'),
      '--json',
    ],
    { cwd: process.cwd(), encoding: 'utf8' },
  );
  return JSON.parse(ausgabe.trim().split('\n').pop() ?? '{}') as Zugaenge;
}

let vorhanden: Zugaenge | null = null;
/** Erst im Test anlegen (übersprungene Projekte legen nichts an); je Lauf einmal. */
const zugaenge = () => (vorhanden ??= beispielkonten());
const passwort = (p: string | null) => p ?? process.env.BEISPIEL_PASSWORT ?? '';

/**
 * Fremde oder erfundene Adresse: die Seite „nicht gefunden“ ohne Daten, mit noindex (kein Unterschied zu „gibt es nicht“).
 * Status 200 oder 404 ist dokumentiertes Verhalten von Next, kein veralteter Test: Mit Cache Components beginnen
 * Seitenantworten als Stream mit 200; ein notFound() aus dynamischen Daten kommt erst danach und ergibt dann ein Soft-404
 * (Next-Doku loading.md „Status codes“: 200 und `noindex`). Der Schutz gegen fremde IDs (IDOR) bleibt geprüft: sichtbare
 * Seite „nicht gefunden“ (Text aus messages), keine Daten, noindex. Offener Punkt (Endprüfung Stufe C, Soft-404): Sobald
 * diese Seiten echtes 404 liefern, wieder auf 404 verschärfen.
 */
async function nichtGefunden(page: Page, pfad: string) {
  const seite = await page.context().newPage();
  try {
    const antwort = await seite.goto(pfad);
    expect([200, 404]).toContain(antwort?.status());
    await expect(seite.getByRole('heading', { level: 1, name: fehlerTexte.de.fehlerseiten.nichtGefunden.titel })).toBeVisible();
    await expect(seite.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
  } finally {
    await seite.close();
  }
}

function sammleKonsolenfehler(page: Page): string[] {
  const fehler: string[] = [];
  page.on('console', (n) => n.type() === 'error' && fehler.push(n.text()));
  page.on('pageerror', (e) => fehler.push(String(e)));
  return fehler;
}

async function emailAnmelden(page: Page, email: string, pw: string) {
  await page.goto('/anmelden');
  await page.getByLabel(k.felder.email).fill(email);
  await page.getByLabel(k.felder.passwort, { exact: true }).filter({ visible: true }).fill(pw);
  await page.getByRole('button', { name: k.anmelden.absenden, exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/mein-bereich/);
}

/** Berliner Kalendertag in n Tagen (JJJJ-MM-TT). */
function tag(n: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date(Date.now() + n * 86_400_000));
}

test.beforeEach(async ({ page, request }, info) => {
  test.skip(info.project.name !== 'desktop', 'Abläufe mit Anmeldung nur einmal je Lauf');
  test.skip((await request.get('/anmelden')).status() === 404, 'Funktion „konten“ ist aus – Server mit FUNKTION_KONTEN=an starten');
  const kinder = await request.get('/mein-bereich/kinder', { maxRedirects: 0 });
  test.skip(kinder.status() === 404, 'Funktion „lernplattform“ ist aus – Server mit FUNKTION_LERNPLATTFORM=an starten');
  await eigeneAbsenderAdresse(page);
});

test('Lehrkraft: Heute → Anwesenheit auf einem Bildschirm, Abmeldung vorbelegt, speichern (B-23)', async ({ page }) => {
  test.setTimeout(180_000);
  const fehler = sammleKonsolenfehler(page);
  const { lehrkraft, lernplattform: lp } = zugaenge();
  await emailAnmelden(page, lehrkraft.email, passwort(lehrkraft.passwort));

  // Lehrkraft: zweiter Faktor ist Pflicht – erst einrichten, dann geht es in den Unterricht
  await expect(page).toHaveURL(/\/mein-bereich\/konto\?faktor=pflicht$/);
  await page.getByLabel(m.konto.zweiFaktor.schritt1).fill(passwort(lehrkraft.passwort));
  await page.getByRole('button', { name: m.konto.zweiFaktor.weiter }).click();
  const geheimnis = (await page.getByTestId('totp-geheimnis').innerText()).trim();
  const totp = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(geheimnis), digits: 6, period: 30 });
  await page.getByLabel(m.konto.zweiFaktor.code).fill(totp.generate());
  await page.getByRole('button', { name: m.konto.zweiFaktor.bestaetigen }).click();
  await expect(page).toHaveURL(/faktor=eingerichtet/);

  await page.goto('/mein-bereich/unterricht');
  await expect(page.getByRole('heading', { level: 1, name: u.titel })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: u.heute.titel })).toBeVisible();
  // Fremde oder erfundene Gruppe: „nicht gefunden“ (kein Unterschied zu „gibt es nicht“)
  await nichtGefunden(page, `/mein-bereich/unterricht/${randomUUID()}`);

  await page.getByRole('link', { name: `${u.heute.anwesenheit}: ${lp.gruppe}, 16:00–17:30` }).click();
  await expect(page.getByRole('heading', { level: 2, name: u.anwesenheit.erfassen.titel })).toBeVisible();
  const status = u.anwesenheit.erfassen.status;
  // Zeynep ist von den Eltern für heute abgemeldet → „entschuldigt“ vorbelegt
  const zeynep = page.getByRole('group', { name: lp.kinder.zeynep.name });
  await expect(zeynep.getByRole('radio', { name: status.entschuldigt })).toBeChecked();
  await expect(page.getByText(u.anwesenheit.erfassen.fehlmeldung)).toBeVisible();
  await expect(page.getByRole('group', { name: lp.kinder.emre.name }).getByRole('radio', { name: status.anwesend })).toBeChecked();

  // Yunus fehlt – ein Druck, dann ein Knopf für alle
  const yunus = page.getByRole('group', { name: lp.kinder.yunus.name });
  await yunus.getByText(status.fehlt, { exact: true }).click();
  await expect(yunus.getByRole('radio', { name: status.fehlt })).toBeChecked();
  await expect(page.getByText(u.anwesenheit.erfassen.zaehler.replace('{anwesend}', '1').replace('{gesamt}', '3'))).toBeVisible();
  // Speichern per Tastatur (Z-07 F-2, WCAG 2.4.3): Der Fokus bleibt auf dem Knopf statt auf <body>, „Gespeichert.“ kommt
  // über role=status
  const speichern = page.getByRole('button', { name: u.anwesenheit.erfassen.speichern });
  await speichern.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: u.anwesenheit.erfassen.gespeichert })).toBeVisible();
  await expect(speichern).toBeFocused();

  // Gespeichert: nach dem Neuladen steht „fehlt“ (erfasst) statt der Vorbelegung
  await page.reload();
  await expect(page.getByRole('group', { name: lp.kinder.yunus.name }).getByRole('radio', { name: status.fehlt })).toBeChecked();
  await page.goto(`/mein-bereich/unterricht/${lp.gruppeId}`);
  // Abschluss der Stunde: Die Anwesenheit steht da, zwei Antworten genügen, dann geht das Tor zur nächsten Stunde auf
  const abschluss = page.locator('#abschluss');
  await expect(abschluss.getByText(u.gruppe.schluss.anzahl.replace('{erfasst}', '3').replace('{gesamt}', '3'))).toBeVisible();
  const tor = abschluss.getByText(u.heute.naechster);
  await expect(tor).toBeHidden();
  const antworten = abschluss.getByRole('button', { pressed: false });
  for (let offen = await antworten.count(); offen > 0; offen--) {
    await antworten.first().click();
    await expect(antworten).toHaveCount(offen - 1);
  }
  await expect(abschluss.getByRole('heading', { name: u.gruppe.schluss.fertig })).toBeVisible();
  await expect(tor).toBeVisible();

  // Gruppenchat (nur mit Funktion „chat“): Die Leitung schreibt auch außerhalb der Chatzeiten. Senden über den Knopf per
  // Tastatur – danach steht der Fokus im leeren Feld, nicht auf <body> (Z-07 F-1, WCAG 2.4.3)
  const chatAdresse = `/mein-bereich/gruppen/${lp.gruppeId}/chat`;
  if ((await page.request.get(chatAdresse)).status() === 200) {
    await page.goto(chatAdresse);
    const feld = page.getByRole('textbox', { name: c.eingabe });
    await expect(feld).toBeEnabled();
    const probe = `Tastaturprobe ${randomBytes(3).toString('hex')}`;
    await feld.fill(probe);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: c.senden, exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('log').getByText(probe)).toBeVisible();
    await expect(feld).toBeFocused();
    await expect(feld).toHaveValue('');
  }

  expect(fehler.filter((f) => /Content Security Policy|Refused to/.test(f))).toEqual([]);
});

test('Eltern: Kind fehlt melden → erscheint als abgemeldet; fremde Kinder und Lehrkraft-Seiten bleiben zu', async ({ page }) => {
  test.setTimeout(120_000);
  const fehler = sammleKonsolenfehler(page);
  const { eltern, lernplattform: lp } = zugaenge();
  await emailAnmelden(page, eltern.email, passwort(eltern.passwort));

  await page.goto('/mein-bereich/kinder');
  await expect(page.getByRole('heading', { level: 1, name: d.titel })).toBeVisible();
  await page.getByRole('link', { name: d.karte.oeffnenAria.replace('{name}', lp.kinder.emre.name) }).click();
  await expect(page.getByRole('heading', { level: 1, name: lp.kinder.emre.name })).toBeVisible();

  // Sichtabnahme X-1: Konto-Seiten zeigen im Kopf das Konto statt „Anmelden“ (Menü mit Mein Bereich und Abmelden)
  const kopfzeile = page.locator('header');
  await expect(kopfzeile.getByRole('link', { name: kopf.anmelden, exact: true })).toHaveCount(0);
  const kontoKnopf = kopfzeile.getByRole('button', { name: new RegExp(`: ${kopf.kontoMenue}$`) });
  await kontoKnopf.click();
  await expect(kontoKnopf).toHaveAttribute('aria-expanded', 'true');
  await expect(kopfzeile.getByRole('link', { name: kopf.meinBereich, exact: true })).toBeVisible();
  await expect(kopfzeile.getByRole('button', { name: kopf.abmelden, exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(kontoKnopf).toHaveAttribute('aria-expanded', 'false');
  await expect(kontoKnopf).toBeFocused();

  const fehlen = page.getByRole('region', { name: d.detail.fehlenTitel });
  // EK-1: die nächsten Termine als Radiogruppe (deutsches Datum vom Server, kein natives Datumsfeld mehr)
  // Das Formular liegt hinter der Taste „{name} fehlt am {tag}“
  await fehlen.locator('summary').click();
  const termine = fehlen.getByRole('group', { name: d.detail.fehlen.datum });
  await expect(fehlen.locator('input[type=date]')).toHaveCount(0);
  const kurz = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
  const wahl = termine.getByRole('radio', { disabled: false }).nth(1);
  const tagWahl = (await wahl.getAttribute('value')) ?? '';
  expect(tagWahl >= tag(0)).toBe(true);
  const datum = kurz.format(new Date(`${tagWahl}T12:00:00Z`));
  await expect(termine.getByText(datum, { exact: true })).toBeVisible();
  await wahl.check();
  await fehlen.getByText(d.detail.fehlen.gruende.familie, { exact: true }).click();
  // Der Knopf nennt Kind und Tag: „{name} für {tag} abmelden“
  await fehlen.getByRole('button', { name: new RegExp(d.detail.fehlen.senden.replace(/\{\w+\}/g, '.+')) }).click();
  await expect(fehlen.getByRole('status').filter({ hasText: d.detail.fehlen.gesendet })).toBeVisible();
  await expect(fehlen.getByText(`${datum} – ${d.detail.fehlen.gruende.familie}`)).toBeVisible();
  // Der gemeldete Termin ist danach gesperrt
  await expect(termine.locator(`input[value="${tagWahl}"]`)).toBeDisabled();

  // Öffentliche Seiten bleiben statisch und ohne Sitzung (K-01): dort steht weiter „Anmelden“, kein Kontoknopf
  await page.goto('/gebetszeiten');
  await expect(page.locator('header').getByRole('link', { name: kopf.anmelden, exact: true })).toBeVisible();
  await expect(page.locator('header').getByRole('button', { name: new RegExp(`: ${kopf.kontoMenue}$`) })).toHaveCount(0);

  // Gruppenisolation: fremdes Kind „nicht gefunden“, Lehrkraft-Seiten führen zurück nach Mein Bereich
  await nichtGefunden(page, `/mein-bereich/kinder/${randomUUID()}`);
  await page.goto(`/mein-bereich/unterricht/${lp.gruppeId}`);
  await expect(page).toHaveURL(/\/mein-bereich$/);

  expect(fehler.filter((f) => /Content Security Policy|Refused to/.test(f))).toEqual([]);
});
