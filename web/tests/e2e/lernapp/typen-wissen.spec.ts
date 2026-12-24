import { expect, type Locator, type Page, test } from '@playwright/test';
import ar from '../../../messages/lernapp/ar.json';
import de from '../../../messages/lernapp/de.json';
import { startFolge, verschiebe } from '../../../src/lib/lernapp/aufgaben/auswertung/reihenfolge';
import type { AufgabeVon } from '../../../src/lib/lernapp/aufgaben/schema';
import { formatiere } from '../../../src/lib/lernapp/format';
import { ernsteBefunde, liveRegion } from './hilfen';
import { bietePaketeAn, lektion } from './synthetisch';

/**
 * Übungstypen aus L2-03 (PLAN §4 „Wissenskurs“, Koran-Arabisch; KERN 4.0 §7–§8): `wahr_falsch`, `zuordnen`, `reihenfolge`,
 * `fallfrage` und `koran_wort` je per Tastatur (desktop) und per Tippen (telefon), dazu die arabische Oberfläche von rechts
 * nach links mit deutschem Inhalt. Die Inhalte sind Platzhalter (KI-Regel 2) in einem synthetischen Paket, das der Test
 * selbst ausliefert. Dazu der Wissenskurs mit echten Paketen (Endabnahme Z-L02, Vorführpfad Station 6): die Testeinheit
 * `islam.grund.test` aus dem Seed (Testfreigaben zweier Prüfkonten, `drizzle/seeds/lernapp-test-wissen.ts`) im Lernpfad mit
 * Prüfvermerk ohne Namen und aufklappbarem Inhalt (alle Aussagen mit Quellenzeile), die Gegenprobe mit nur einer Freigabe
 * trägt nie einen Prüfvermerk (ohne Vorschau fehlt sie, mit der Vorschau `lernapp_wissen_vorschau` steht sie nur als
 * „Entwurf“ da, L3-E22), die Lektion ist spielbar mit Quellenzeile, der inhaltlichen Frage von Zuordnen/Reihenfolge und der
 * Kennzeichnung „Strittiges Thema“.
 */

test.use({ serviceWorkers: 'block' });

type Bedienung = 'tastatur' | 'tippen';
type Texte = typeof de;

const WF: AufgabeVon<'wahr_falsch'> = {
  typ: 'wahr_falsch',
  schluessel: 'tr.a1.e09.l01.a01',
  anweisung: 'stimmtDas',
  sprache: 'de',
  aussage: '[Aussage 1]',
  wahr: false,
  begruendung: '[Begründung 1]',
  quelle: '[Werk, Kapitel, Ausgabe]',
};
const ZO: AufgabeVon<'zuordnen'> = {
  typ: 'zuordnen',
  schluessel: 'tr.a1.e09.l01.a02',
  anweisung: 'ordneZu',
  sprache: 'de',
  kategorien: ['[Kategorie A]', '[Kategorie B]', '[Kategorie C]'],
  eintraege: [
    { text: '[Eintrag 1]', kategorie: 0 },
    { text: '[Eintrag 2]', kategorie: 1 },
    { text: '[Eintrag 3]', kategorie: 2 },
  ],
  quelle: '[Werk, Kapitel, Ausgabe]',
};
const RF: AufgabeVon<'reihenfolge'> = {
  typ: 'reihenfolge',
  schluessel: 'tr.a1.e09.l01.a03',
  anweisung: 'ordne',
  sprache: 'de',
  schritte: ['[Schritt 1]', '[Schritt 2]', '[Schritt 3]', '[Schritt 4]'],
};
const FF: AufgabeVon<'fallfrage'> = {
  typ: 'fallfrage',
  schluessel: 'tr.a1.e09.l01.a04',
  anweisung: 'waehleAntwort',
  sprache: 'de',
  fall: '[Fall 1]',
  frage: '[Frage 1]',
  optionen: ['[Antwort A]', '[Antwort B]', '[Antwort C]'],
  richtig: 1,
  begruendung: '[Begründung 2]',
};
const KW: AufgabeVon<'koran_wort'> = {
  typ: 'koran_wort',
  schluessel: 'tr.a1.e09.l01.a05',
  anweisung: 'waehleBedeutung',
  wort: { stelle: '0:0:1', text: '[Wortform 1]', sprache: 'ar' },
  optionen: [
    { kennung: 'test.bedeutung.1', text: '[Bedeutung 1]', sprache: 'de' },
    { kennung: 'test.bedeutung.2', text: '[Bedeutung 2]', sprache: 'de' },
    { kennung: 'test.bedeutung.3', text: '[Bedeutung 3]', sprache: 'de' },
  ],
  richtig: 0,
};
const L01 = 'tr-aus-de.a1.e09.l01';
const L02 = 'tr-aus-de.a1.e09.l02';
const umbenannt = <T extends { schluessel: string }>(a: T, l: string): T => ({ ...a, schluessel: a.schluessel.replace('.l01.', `.${l}.`) });

test.beforeEach(async ({ page }) => {
  await bietePaketeAn(page, [
    {
      schluessel: 'tr.a1.e09',
      stufe: 'a1',
      thema: '[Testeinheit Wissen]',
      lektionen: [
        lektion(L01, [WF, ZO, RF, FF, KW]),
        lektion(
          L02,
          [WF, ZO, RF, FF].map((a) => umbenannt(a, 'l02')),
        ),
      ],
    },
  ]);
});

const uebung = (page: Page, typ: string) => page.locator(`main form[data-aufgabe="${typ}"]`);

async function druecke(page: Page, ziel: Locator, art: Bedienung) {
  if (art === 'tippen') await ziel.tap();
  else {
    await ziel.focus();
    await page.keyboard.press('Enter');
  }
}

async function pruefen(page: Page, t: Texte, art: Bedienung) {
  await druecke(page, page.getByRole('button', { name: t.spieler.pruefen, exact: true }), art);
}

async function weiter(page: Page, t: Texte, art: Bedienung) {
  const knopf = page.getByRole('button', { name: t.spieler.weiter, exact: true });
  await expect(knopf).toBeVisible();
  if (art === 'tastatur') await expect(knopf).toBeFocused();
  await druecke(page, knopf, art);
}

/** Option einer Radiogruppe wählen (Tastatur: Leertaste, `abgeben` = Enter prüft). */
async function waehle(page: Page, t: Texte, art: Bedienung, radio: Locator, { abgeben = true } = {}) {
  await expect(radio).toBeAttached();
  if (art === 'tippen') {
    // das Optionsfeld liegt (unsichtbar) in seinem Label: getippt wird das Label
    await radio.locator('xpath=ancestor::label[1]').tap();
    await expect(radio).toBeChecked();
    if (abgeben) await pruefen(page, t, art);
  } else {
    await radio.focus();
    await page.keyboard.press('Space');
    await expect(radio).toBeChecked();
    if (abgeben) await page.keyboard.press('Enter');
  }
}

const radio = (scope: Page | Locator, name: string) => scope.getByRole('radio', { name, exact: true });

/** Schritte sortieren: je Ziel-Stelle den Schritt nach oben schieben (Tastatur: Alt + Pfeil, Tippen: Knopf). */
async function sortiere(page: Page, t: Texte, art: Bedienung, ui: 'de' | 'ar', aufgabe: AufgabeVon<'reihenfolge'> = RF) {
  // Startfolge wie in der Übung: gemischt mit dem Schlüssel der Aufgabe
  let folge = startFolge(aufgabe);
  for (let ziel = 0; ziel < folge.length; ziel++) {
    while (folge.indexOf(ziel) > ziel) {
      const pos = folge.indexOf(ziel);
      const text = aufgabe.schritte[ziel]!;
      const hoch = page.getByRole('button', { name: formatiere(t.aufgaben.reihenfolge.hoch, { text }, ui), exact: true });
      if (art === 'tippen') await hoch.tap();
      else {
        await hoch.focus();
        await page.keyboard.press('Alt+ArrowUp');
      }
      folge = verschiebe(folge, pos, -1);
      await expect(liveRegion(page)).toHaveText(formatiere(t.aufgaben.reihenfolge.verschoben, { text, nr: pos, anzahl: folge.length }, ui));
      if (art === 'tastatur') {
        // der Fokus bleibt beim verschobenen Schritt (am oberen Rand auf „nach unten“)
        const knopf =
          pos - 1 === 0 ? formatiere(t.aufgaben.reihenfolge.runter, { text }, ui) : formatiere(t.aufgaben.reihenfolge.hoch, { text }, ui);
        await expect(page.getByRole('button', { name: knopf, exact: true })).toBeFocused();
      }
    }
  }
  const reihe = await uebung(page, 'reihenfolge').locator('ol > li span[lang="de"]').allInnerTexts();
  expect(reihe).toEqual(aufgabe.schritte);
}

async function richtig(page: Page, t: Texte, art: Bedienung) {
  await expect(liveRegion(page)).toContainText(t.spieler.richtig);
  await weiter(page, t, art);
}

async function spiele(page: Page, art: Bedienung) {
  const t = de;
  await page.goto(`/lern-app/de/tr-aus-de/ueben?l=${L01}`);

  // 1 wahr_falsch: Aussage in ihrer Sprache, Urteil, danach Ergebnis in Worten, Begründung, Quelle aufklappbar
  await expect(page.getByRole('heading', { name: t.aufgaben.wahr_falsch.stimmtDas })).toBeVisible();
  await expect(uebung(page, 'wahr_falsch').locator('p[lang="de"]').first()).toHaveText('[Aussage 1]');
  expect(await ernsteBefunde(page, `${art} wahr_falsch`)).toEqual([]);
  await waehle(page, t, art, radio(page, t.aufgaben.wahr_falsch.stimmtNicht));
  await expect(liveRegion(page)).toContainText(t.spieler.richtig);
  const weiterKnopf = page.getByRole('button', { name: t.spieler.weiter, exact: true });
  if (art === 'tastatur') await expect(weiterKnopf).toBeFocused();
  await expect(uebung(page, 'wahr_falsch')).toContainText(t.aufgaben.wahr_falsch.ergebnisFalsch);
  await expect(uebung(page, 'wahr_falsch').locator('bdi[lang="de"]').first()).toHaveText('[Begründung 1]');
  // Quellenzeile aufklappen (eigenes Bedienelement, danach weiter mit „Weiter“)
  await druecke(page, page.getByText(t.aufgaben.wissen.quelleZeigen, { exact: true }), art);
  await expect(page.getByText('[Werk, Kapitel, Ausgabe]', { exact: true })).toBeVisible();
  expect(await ernsteBefunde(page, `${art} wahr_falsch nach der Antwort`)).toEqual([]);
  await druecke(page, weiterKnopf, art);

  // 2 zuordnen: je Eintrag eine Radiogruppe (Legende = Eintrag)
  await expect(page.getByRole('heading', { name: t.aufgaben.zuordnen.ordneZu })).toBeVisible();
  expect(await ernsteBefunde(page, `${art} zuordnen`)).toEqual([]);
  const ziel = ['[Kategorie A]', '[Kategorie B]', '[Kategorie C]'];
  for (const [i, e] of ZO.eintraege.entries())
    await waehle(page, t, art, radio(page.getByRole('group', { name: e.text, exact: true }), ziel[i]!), {
      abgeben: i === ZO.eintraege.length - 1,
    });
  await expect(page.getByText(t.aufgaben.zuordnen.passt)).toHaveCount(3);
  await richtig(page, t, art);

  // 3 reihenfolge: auf dem Desktop zuerst ungeordnet prüfen (Rückmeldung je Stelle, kommt am Ende noch einmal)
  await expect(page.getByRole('heading', { name: t.aufgaben.reihenfolge.ordne })).toBeVisible();
  if (art === 'tastatur') {
    expect(await ernsteBefunde(page, `${art} reihenfolge`)).toEqual([]);
    await pruefen(page, t, art);
    await expect(liveRegion(page)).toContainText(t.spieler.falsch);
    await expect(liveRegion(page)).toContainText(t.spieler.spaeter);
    await expect(uebung(page, 'reihenfolge')).toContainText(formatiere(t.aufgaben.reihenfolge.gehoertAn, { nr: 1 }, 'de'));
    await weiter(page, t, art);
  } else {
    expect(await ernsteBefunde(page, `${art} reihenfolge`)).toEqual([]);
    await sortiere(page, t, art, 'de');
    await pruefen(page, t, art);
    await richtig(page, t, art);
  }

  // 4 fallfrage: Hinweis „keine Auskunft für eigene Fälle“
  await expect(page.getByRole('heading', { name: t.aufgaben.fallfrage.waehleAntwort })).toBeVisible();
  await expect(page.getByText(t.aufgaben.fallfrage.hinweis)).toBeVisible();
  expect(await ernsteBefunde(page, `${art} fallfrage`)).toEqual([]);
  await waehle(page, t, art, radio(page, '[Antwort B]'));
  await expect(uebung(page, 'fallfrage')).toContainText('[Begründung 2]');
  await richtig(page, t, art);

  // 5 koran_wort: Wortform in der Koranschrift mit Stelle, Bedeutungen als Radiogruppe
  await expect(page.getByRole('heading', { name: t.aufgaben.koran_wort.waehleBedeutung })).toBeVisible();
  await expect(uebung(page, 'koran_wort').locator('p[lang="ar"][dir="rtl"].font-quran')).toHaveText('[Wortform 1]');
  await expect(uebung(page, 'koran_wort')).toContainText(formatiere(t.aufgaben.koran_wort.stelle, { stelle: '0:0:1' }, 'de'));
  expect(await ernsteBefunde(page, `${art} koran_wort`)).toEqual([]);
  await waehle(page, t, art, radio(page, '[Bedeutung 1]'));
  await richtig(page, t, art);

  // Desktop: die Reihenfolge kommt noch einmal – jetzt per Tastatur sortieren
  if (art === 'tastatur') {
    await expect(page.getByText(formatiere(t.spieler.nochEinmal, { nr: 1, anzahl: 1 }, 'de'), { exact: true })).toBeVisible();
    // beim zweiten Versuch liegt sie anders (`mischsalz`)
    await sortiere(page, t, art, 'de', { ...RF, schluessel: `${RF.schluessel}~1` });
    await pruefen(page, t, art);
    await richtig(page, t, art);
  }

  await expect(page.getByRole('heading', { name: t.spieler.fertigTitel })).toBeVisible();
  const imErsten = art === 'tastatur' ? 4 : 5;
  await expect(page.getByText(formatiere(t.spieler.fertigText, { richtig: imErsten, gesamt: 5 }, 'de'), { exact: true })).toBeVisible();
  // B-30: Zeichen des Abschlusses ist der Teppich der Einheit (`Knuepfmoment`): Der Streifen dieser Lektion liegt, der Stand der
  // Einheit zählt genau eine Lektion dazu
  await expect(page.locator('main .einheitsteppich [data-lage="hier"]')).toHaveCount(1);
  await expect(page.locator('main .fertig-einheit')).toContainText(formatiere(t.lernpfad.fortschritt, { erledigt: 1, gesamt: 2 }, 'de'));
}

test.describe('Übungstypen aus L2-03 (Wissenskurs, Koran-Arabisch)', () => {
  test('Deutsch: alle fünf Typen nur mit der Tastatur', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Tastatur auf dem Desktop, Tippen auf dem Telefon');
    test.setTimeout(150_000);
    await spiele(page, 'tastatur');
  });

  test('Deutsch: alle fünf Typen per Tippen', async ({ page }, info) => {
    test.skip(info.project.name !== 'telefon', 'Tippen auf dem Telefon, Tastatur auf dem Desktop');
    test.setTimeout(150_000);
    await spiele(page, 'tippen');
  });

  test('Arabische Oberfläche (RTL), deutscher Inhalt (LTR): wahr_falsch, zuordnen, reihenfolge, fallfrage', async ({ page }, info) => {
    test.setTimeout(150_000);
    const art: Bedienung = info.project.name === 'telefon' ? 'tippen' : 'tastatur';
    const t = ar as unknown as Texte;
    await page.goto(`/lern-app/ar/tr-aus-de/ueben?l=${L02}`);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    await expect(page.getByRole('heading', { name: t.aufgaben.wahr_falsch.stimmtDas })).toBeVisible();
    await expect(uebung(page, 'wahr_falsch').locator('p[lang="de"][dir="ltr"]')).toHaveText('[Aussage 1]');
    expect(await ernsteBefunde(page, `${art} ar wahr_falsch`)).toEqual([]);
    await waehle(page, t, art, radio(page, t.aufgaben.wahr_falsch.stimmtNicht));
    await expect(uebung(page, 'wahr_falsch')).toContainText(t.aufgaben.wahr_falsch.ergebnisFalsch);
    await richtig(page, t, art);

    await expect(page.getByRole('heading', { name: t.aufgaben.zuordnen.ordneZu })).toBeVisible();
    await expect(uebung(page, 'zuordnen').locator('legend[lang="de"][dir="ltr"]').first()).toBeAttached();
    const ziel = ['[Kategorie A]', '[Kategorie B]', '[Kategorie A]'];
    for (const [i, e] of ZO.eintraege.entries())
      await waehle(page, t, art, radio(page.getByRole('group', { name: e.text, exact: true }), ziel[i]!), {
        abgeben: i === ZO.eintraege.length - 1,
      });
    // der dritte Eintrag gehört woandershin: Hinweis mit deutscher Kategorie, isoliert in der arabischen Zeile
    await expect(liveRegion(page)).toContainText(t.spieler.falsch);
    await expect(uebung(page, 'zuordnen').locator('bdi[lang="de"][dir="ltr"]', { hasText: '[Kategorie C]' })).toBeVisible();
    expect(await ernsteBefunde(page, `${art} ar zuordnen`)).toEqual([]);
    await weiter(page, t, art);

    await expect(page.getByRole('heading', { name: t.aufgaben.reihenfolge.ordne })).toBeVisible();
    expect(await ernsteBefunde(page, `${art} ar reihenfolge`)).toEqual([]);
    await sortiere(page, t, art, 'ar', umbenannt(RF, 'l02'));
    await pruefen(page, t, art);
    await richtig(page, t, art);

    await expect(page.getByRole('heading', { name: t.aufgaben.fallfrage.waehleAntwort })).toBeVisible();
    expect(await ernsteBefunde(page, `${art} ar fallfrage`)).toEqual([]);
    await waehle(page, t, art, radio(page, '[Antwort B]'));
    await richtig(page, t, art);

    // zuordnen kommt noch einmal (ohne Strafe)
    await expect(page.getByText(formatiere(t.spieler.nochEinmal, { nr: 1, anzahl: 1 }, 'ar'), { exact: true })).toBeVisible();
    for (const [i, e] of ZO.eintraege.entries())
      await waehle(
        page,
        t,
        art,
        radio(page.getByRole('group', { name: e.text, exact: true }), ['[Kategorie A]', '[Kategorie B]', '[Kategorie C]'][i]!),
        {
          abgeben: i === ZO.eintraege.length - 1,
        },
      );
    await richtig(page, t, art);
    await expect(page.getByRole('heading', { name: t.spieler.fertigTitel })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
});

test('Zuordnen mit fünf Kategorien am Telefon: ein Eintrag nach dem anderen, Übersicht, Ändern, Prüfen (Welle 23, B5)', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'telefon', 'am Rechner liegen alle Einträge nebeneinander');
  const t = de;
  const L10 = 'tr-aus-de.a1.e10.l01';
  const viele: AufgabeVon<'zuordnen'> = {
    ...ZO,
    schluessel: 'tr.a1.e10.l01.a01',
    frage: '[Ordne zu – Platzhalter]',
    kategorien: ['A', 'B', 'C', 'D', 'E'].map((k) => `[Kategorie ${k}]`),
    eintraege: [0, 1, 2, 3, 4].map((kategorie) => ({ text: `[Eintrag ${kategorie + 1}]`, kategorie })),
  };
  await bietePaketeAn(page, [
    { schluessel: 'tr.a1.e10', stufe: 'a1', thema: '[Testeinheit Zuordnen]', lektionen: [lektion(L10, [viele])] },
  ]);
  await page.goto(`/lern-app/de/tr-aus-de/ueben?l=${L10}`);
  const form = uebung(page, 'zuordnen');
  const stelle = (nr: number) => form.getByText(formatiere(t.aufgaben.zuordnen.stelle, { nr, anzahl: 5 }, 'de'), { exact: true });
  for (let nr = 1; nr <= 5; nr++) {
    await expect(stelle(nr)).toBeVisible();
    // genau eine Radiogruppe im Bild, ohne Rollen
    await expect(form.getByRole('group')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
    if (nr === 1) expect(await ernsteBefunde(page, 'zuordnen Schritt 1')).toEqual([]);
    const eintrag = Number((await form.locator('legend:visible, .zuordnen-eintrag').last().innerText()).match(/\d/)![0]);
    // der erste Tipp liegt absichtlich daneben und wird in der Übersicht geändert
    const kategorie = 'ABCDE'[nr === 1 ? eintrag % 5 : eintrag - 1]!;
    await radio(page, `[Kategorie ${kategorie}]`).locator('xpath=ancestor::label[1]').tap();
  }
  await expect(form.getByText(t.aufgaben.zuordnen.uebersicht, { exact: true })).toBeFocused();
  expect(await ernsteBefunde(page, 'zuordnen Übersicht')).toEqual([]);
  const zeile = form.locator('.zuordnen-liste button').first();
  const eintrag = Number((await zeile.locator('strong').innerText()).match(/\d/)![0]);
  await zeile.tap();
  await expect(stelle(1)).toBeVisible();
  await radio(page, `[Kategorie ${'ABCDE'[eintrag - 1]}]`)
    .locator('xpath=ancestor::label[1]')
    .tap();
  await expect(form.getByText(t.aufgaben.zuordnen.uebersicht, { exact: true })).toBeVisible();
  await pruefen(page, t, 'tippen');
  await expect(liveRegion(page)).toContainText(t.spieler.richtig);
  await expect(form.getByText(t.aufgaben.zuordnen.passt).filter({ visible: true })).toHaveCount(5);
});

test.describe('Wissenskurs mit echten Paketen (Testeinheit aus dem Seed, Vorführpfad Station 6)', () => {
  const E = 'islam.grund.test';
  const QUELLE = '[Testquelle – Platzhalter], [Kitab] › [Bab], [Testausgabe], Bd. 1, S. 1';
  // wie im Paket (`wissensAufgabe`): Startfolge der Übung hängt an Schlüssel und Schritten
  const RF_TEST: AufgabeVon<'reihenfolge'> = {
    typ: 'reihenfolge',
    schluessel: `${E}.l01.q03`,
    anweisung: 'ordne',
    sprache: 'de',
    quelle: '[Testquelle – Platzhalter], [Kitab] › [Bab], [Testausgabe], Bd. 1, S. 2',
    schritte: ['[Schritt 1]', '[Schritt 2]', '[Schritt 3]'],
  };

  test('Lernpfad mit Prüfvermerk ohne Namen und Inhalt der Lektion, Gegenprobe fehlt; Lektion spielbar mit Quellenzeile, Frage und Kennzeichnung', async ({
    page,
  }, info) => {
    test.setTimeout(150_000);
    const art: Bedienung = info.project.name === 'telefon' ? 'tippen' : 'tastatur';
    const t = de;
    await page.goto('/lern-app/de/islam');
    const link = page.locator(`main li a[href="/lern-app/de/islam/ueben?l=${E}.l01"]`);
    await expect(link).toBeVisible();
    await expect(link).toContainText('[Testlektion Wissen – Platzhalter]');
    // Gegenprobe: eine Aussage mit nur einer Freigabe → ihre Lektion trägt nie einen Prüfvermerk; ohne Vorschau ist sie
    // nirgends, mit Vorschau (L3-E22, am Hinweis der Kursseite erkennbar) nur als Entwurf
    await expect(page.locator(`[data-pruefvermerk="${E}.l02"]`)).toHaveCount(0);
    if ((await page.locator('[data-wissen-entwurf="kurs"]').count()) > 0) {
      await expect(page.locator(`[data-entwurf="${E}.l02"]`)).toContainText(t.lernpfad.entwurfVermerk);
      await expect(page.locator(`[data-entwurf="${E}.l01"]`)).toHaveCount(0);
    } else await expect(page.locator(`main a[href*="${E}.l02"]`)).toHaveCount(0);
    const vermerk = page.locator(`[data-pruefvermerk="${E}.l01"]`);
    await expect(vermerk).toContainText(t.lernpfad.pruefvermerk.split('{datum}')[0]!);
    await expect(vermerk).toContainText(t.lernpfad.fuerKinder);
    // die Aussage s02 ist (als Platzhalter) strittig markiert
    await expect(vermerk).toContainText(t.lernpfad.strittig);
    await expect(page.locator('main')).not.toContainText('Testprüfung');
    // Inhalt der Lektion: alle drei Aussagen mit Quellenzeile, auch s03 ohne Quizfrage (KERN 4.0 §2.3)
    const inhalt = page.locator(`[data-lektionsinhalt="${E}.l01"]`);
    await druecke(page, inhalt.locator('summary'), art);
    await expect(inhalt.locator('p[lang="de"]')).toHaveText([
      '[Testaussage eins – Platzhalter, kein Lehrinhalt]',
      '[Testaussage zwei – Platzhalter, kein Lehrinhalt]',
      '[Testaussage drei – Platzhalter, kein Lehrinhalt]',
    ]);
    await expect(inhalt.locator('bdi[lang="de"]')).toHaveText([QUELLE, QUELLE.replace('S. 1', 'S. 2'), QUELLE.replace('S. 1', 'S. 3')]);
    await expect(inhalt.getByText(t.lernpfad.strittigesThema, { exact: true })).toHaveCount(1);
    expect(await ernsteBefunde(page, `${art} wissen-lernpfad`)).toEqual([]);

    await page.goto(`/lern-app/de/islam/ueben?l=${E}.l01`);
    // 1 wahr_falsch mit Quellenzeile der Aussage
    await expect(page.getByRole('heading', { name: t.aufgaben.wahr_falsch.stimmtDas })).toBeVisible();
    await expect(uebung(page, 'wahr_falsch').locator('p[lang="de"]').first()).toHaveText('[Testbehauptung – Platzhalter]');
    await waehle(page, t, art, radio(page, t.aufgaben.wahr_falsch.stimmt));
    await expect(liveRegion(page)).toContainText(t.spieler.richtig);
    // nach der Antwort liegt der Fokus auf „Weiter“; die Quellenzeile ist ein eigenes Bedienelement (wie im synthetischen Teil)
    const weiterKnopf = page.getByRole('button', { name: t.spieler.weiter, exact: true });
    if (art === 'tastatur') await expect(weiterKnopf).toBeFocused();
    await druecke(page, page.getByText(t.aufgaben.wissen.quelleZeigen, { exact: true }), art);
    await expect(page.getByText(QUELLE, { exact: true })).toBeVisible();
    expect(await ernsteBefunde(page, `${art} wissen wahr_falsch`)).toEqual([]);
    await druecke(page, weiterKnopf, art);

    // 2 zuordnen: Kategorien aus den rechten Seiten der Paare, die inhaltliche Frage der Quizfrage steht darüber
    await expect(page.getByRole('heading', { name: t.aufgaben.zuordnen.ordneZu })).toBeVisible();
    await expect(uebung(page, 'zuordnen').locator('p[lang="de"]').first()).toHaveText('[Ordne zu – Platzhalter]');
    const paare = [
      ['[Eintrag A]', '[Kategorie 1]'],
      ['[Eintrag B]', '[Kategorie 2]'],
      ['[Eintrag C]', '[Kategorie 1]'],
    ] as const;
    for (const [i, [eintrag, kategorie]] of paare.entries())
      await waehle(page, t, art, radio(page.getByRole('group', { name: eintrag, exact: true }), kategorie), {
        abgeben: i === paare.length - 1,
      });
    // Aussage s02 ist strittig markiert: nach der Antwort sichtbar ausgewiesen (nicht nur aufgeklappt)
    await expect(uebung(page, 'zuordnen').locator('[data-strittig]')).toHaveText(t.aufgaben.wissen.strittig);
    await richtig(page, t, art);

    // 3 reihenfolge mit inhaltlicher Frage
    await expect(page.getByRole('heading', { name: t.aufgaben.reihenfolge.ordne })).toBeVisible();
    await expect(uebung(page, 'reihenfolge').locator('p[lang="de"]').first()).toHaveText('[Ordne – Platzhalter]');
    await sortiere(page, t, art, 'de', RF_TEST);
    await pruefen(page, t, art);
    await expect(uebung(page, 'reihenfolge').locator('[data-strittig]')).toHaveText(t.aufgaben.wissen.strittig);
    await richtig(page, t, art);

    // 4 fallfrage
    await expect(page.getByRole('heading', { name: t.aufgaben.fallfrage.waehleAntwort })).toBeVisible();
    await expect(page.getByText(t.aufgaben.fallfrage.hinweis)).toBeVisible();
    await waehle(page, t, art, radio(page, '[Antwort B]'));
    await richtig(page, t, art);

    await expect(page.getByRole('heading', { name: t.spieler.fertigTitel })).toBeVisible();
  });
});
