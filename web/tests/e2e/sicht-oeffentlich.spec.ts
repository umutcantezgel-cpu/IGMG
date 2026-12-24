import { expect, test, type Locator, type Page } from '@playwright/test';
import gebetszeiten from '../../messages/bereiche/gebetszeiten.json';
import ort from '../../messages/bereiche/mein-ort.json';
import projekte from '../../messages/bereiche/projekte.json';
import de from '../../messages/de.json';

/**
 * Sichtabnahme Z-04, Befundpaket 2 (öffentliche Seiten): messbare Kriterien für Startseite, Gebetszeiten und Projekte.
 * - Startseite: kein Beitrag älter als ein Jahr, die Eröffnung nur im eigenen Abschnitt (ST-1), auf dem Telefon stehen Name,
 *   nächstes Gebet und Tor im ersten Bildschirm, Einleitung, die sechs Zeiten und zwei Wege folgen zusammen (ST-2), die Beschriftungen des Tagesbogens stehen auf einer Grundlinie (ST-3), nach Isha steht
 *   rechts die Marke „jetzt“ (ST-4).
 * - Gebetszeiten: Reiterleiste einzeilig, aktiver Reiter im Blick (G-1), genau ein „Vollbild“ (G-4), am Telefon alle sechs Zeiten im ersten Bildschirm, Ortsauswahl
 *   so breit wie die Tabelle und Spalten bündig (G-3), Zifferblatt mit Gradzahl (G-2).
 * - Projekte: kein Text läuft über eine Kennzahl-Kachel hinaus (PR-1), Meilensteine als gleich gebaute Zeilen (PR-2);
 *   Runde 2: Name und Status im ersten Bildschirm (PR-4), bei allen erledigten Meilensteinen kein sichtbares
 *   „Abgeschlossen“ (PR-5). Platzhalter „[…]“ erscheinen nicht mehr (PR-3, neu seit der Vorstellung 23.11.2026).
 * Texte aus messages, Inhalte aus den Seeds.
 */
const START = de.start;
const GZ = gebetszeiten.de.gebetszeiten;
const ORT = ort.de.meinOrt;
const PR = projekte.de.projekte;

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    try {
      window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1');
    } catch {
      // Kein Speicher verfügbar: der Hinweis bleibt sichtbar.
    }
  });
});

/** Rechteck eines Elements (Seite, nicht Fenster). */
async function kasten(l: Locator) {
  const k = await l.boundingBox();
  expect(k).not.toBeNull();
  return k!;
}

/** Reiter wählen; vor der Hydrierung bleibt ein Klick wirkungslos, deshalb bis zur Auswahl wiederholen. */
async function waehleReiter(reiter: Locator) {
  await expect(async () => {
    await reiter.click();
    await expect(reiter).toHaveAttribute('aria-selected', 'true', { timeout: 2000 });
  }).toPass({ timeout: 60_000 });
}

async function neuigkeiten(page: Page) {
  return page.getByRole('region', { name: START.neuigkeitenTitel });
}

test.describe('Startseite', () => {
  test('Neuigkeiten: kein Beitrag älter als ein Jahr, die Eröffnung steht nur im eigenen Abschnitt (ST-1)', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('region', { name: START.moschee.titel })).toBeVisible();
    const bereich = await neuigkeiten(page);
    // Ohne frische Meldung entfällt der Abschnitt ganz (Welle 21); mit Meldung gehört der Weg zu allen dazu
    if (await bereich.count()) await expect(bereich.getByRole('link', { name: START.alleNeuigkeiten })).toBeVisible();
    const daten = await bereich.locator('time').evaluateAll((z) => z.map((e) => e.getAttribute('datetime') ?? ''));
    const jahr = new Date();
    jahr.setUTCFullYear(jahr.getUTCFullYear() - 1);
    const grenze = jahr.toISOString().slice(0, 10);
    for (const d of daten) expect(d.slice(0, 10) >= grenze, d).toBe(true);
    await expect(bereich.getByRole('heading', { name: /eröffn/i })).toHaveCount(0);
  });

  // Welle 15: Der erste Bildschirm zeigt Name, nächstes Gebet (eine Zeile) und das Tor. Welle 21: danach Einleitung, die sechs Zeiten, Wege
  test('Telefon: Name, nächstes Gebet und Tor im ersten Bildschirm, danach Einleitung, sechs Zeiten, Gebetszeiten und Kontakt (ST-2)', async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'telefon', 'nur auf dem Telefon');
    await page.setViewportSize({ width: 390, height: 664 });
    await page.goto('/');
    const buehne = page.getByRole('region', { name: START.titel });
    const name = await kasten(buehne.getByRole('heading', { level: 1, name: START.titel }));
    const zeile = buehne.getByRole('complementary', { name: de.leiste.label }).getByRole('button');
    await expect(zeile).toContainText(/[0-2]\d:[0-5]\d/);
    const gebet = await kasten(zeile);
    expect(gebet.y).toBeGreaterThanOrEqual(name.y + name.height);
    expect(gebet.height).toBeGreaterThanOrEqual(48);
    // Der Scheitel des Türbogens steht noch im ersten Bildschirm
    const tuer = await kasten(buehne.locator('.portal-weg'));
    expect(tuer.y).toBeGreaterThan(gebet.y + gebet.height);
    expect(tuer.y).toBeLessThanOrEqual(664);
    // Hinter dem Tor, in dieser Reihenfolge und zusammen in einem Bildschirm
    const einleitung = await kasten(buehne.getByText(START.untertitel, { exact: true }));
    const liste = buehne.locator('#buehne-gebet').getByRole('list', { name: de.leiste.listeHeute });
    await expect(liste.getByRole('listitem')).toHaveCount(6);
    const zeiten = await kasten(liste);
    const weg = await kasten(buehne.getByRole('link', { name: de.kopf.gebetszeiten, exact: true }));
    const kontakt = await kasten(buehne.getByRole('link', { name: de.kopf.kontakt, exact: true }));
    expect(einleitung.y).toBeGreaterThan(tuer.y + tuer.height);
    expect(zeiten.y).toBeGreaterThan(einleitung.y);
    expect(weg.y).toBeGreaterThan(zeiten.y);
    expect(kontakt.y).toBe(weg.y);
    expect(kontakt.y + kontakt.height - einleitung.y).toBeLessThanOrEqual(664);
  });
});

test.describe('Tagesbogen auf /gebetszeiten', () => {
  test('Desktop: die sechs Beschriftungen des Tagesbogens stehen auf einer Grundlinie (ST-3)', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'die einzeilige Reihe gilt ab 36 rem Bogenbreite');
    await page.goto('/gebetszeiten');
    await page.locator('[data-bogen]').scrollIntoViewIfNeeded(); // lädt erst in Sicht
    const namen = page.locator('figure').filter({ hasText: START.bogenTitel }).first().locator('ol > li > span:first-child');
    await expect(namen).toHaveCount(6);
    const oben = await namen.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(oben).size).toBe(1);
    // keine Beschriftung überlappt die nächste
    const lr = await namen.evaluateAll((els) => els.map((e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().right]));
    lr.slice(1).forEach(([links], i) => expect(links).toBeGreaterThanOrEqual(lr[i][1]));
  });

  test('nach Isha steht rechts die Marke „jetzt“ (ST-4)', async ({ page }) => {
    // Isha der Seite lesen, dann mit der Uhr 10 Minuten nach Isha (heute, Europe/Berlin) neu laden
    await page.goto('/gebetszeiten');
    await page.locator('[data-bogen]').scrollIntoViewIfNeeded(); // lädt erst in Sicht
    const figur = page.locator('figure').filter({ hasText: START.bogenTitel }).first();
    const isha = (await figur.locator('ol > li').last().locator('span').last().textContent())!.trim();
    const [h, m] = isha.split(':').map(Number);
    test.skip(h * 60 + m + 10 >= 24 * 60, 'Isha nach 23:50: kein Abend auf diesem Bogen');
    const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
    const zeit = `${String(h + Math.floor((m + 10) / 60)).padStart(2, '0')}:${String((m + 10) % 60).padStart(2, '0')}`;
    // Sommerzeit oder nicht: Berlin-Versatz über die Zeitzone des Datums bestimmen
    const versatz = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', timeZoneName: 'longOffset' })
      .format(new Date(`${heute}T12:00:00Z`))
      .split('GMT')[1];
    await page.clock.install({ time: new Date(`${heute}T${zeit}:00${versatz}`) });
    await page.reload();
    await page.locator('[data-bogen]').scrollIntoViewIfNeeded();
    const bogen = page.locator('figure').filter({ hasText: START.bogenTitel }).first();
    const marke = bogen.getByText(START.bogenJetzt, { exact: true });
    await expect(marke).toBeVisible();
    const f = await kasten(bogen);
    const j = await kasten(marke);
    expect(j.x).toBeGreaterThan(f.x + f.width / 2);
  });
});

test.describe('Gebetszeiten', () => {
  test('Reiterleiste einzeilig, der aktive Reiter steht ganz im Blick (G-1)', async ({ page }) => {
    await page.goto('/gebetszeiten');
    const leiste = page.getByRole('tablist', { name: GZ.ansichtAria, exact: true });
    const reiter = leiste.getByRole('tab');
    await expect(reiter).toHaveCount(5);
    const oben = await reiter.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(oben).size).toBe(1);
    // Letzten Reiter wählen: er wird in den Blick gescrollt
    await waehleReiter(leiste.getByRole('tab', { name: GZ.tabEinstellungen, exact: true }));
    await expect
      .poll(async () => {
        const l = await kasten(leiste);
        const r = await kasten(leiste.getByRole('tab', { name: GZ.tabEinstellungen, exact: true }));
        return r.x >= l.x - 1 && r.x + r.width <= l.x + l.width + 1;
      })
      .toBe(true);
    const seitenbreite = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(seitenbreite).toBeLessThanOrEqual(page.viewportSize()!.width);
  });

  test('genau ein „Vollbild“: am Rechner im Kopf über dem nächsten Gebet, am Telefon unter den sechs Zeiten (G-4)', async ({
    page,
  }, info) => {
    await page.goto('/gebetszeiten');
    const vollbild = page.getByRole('link', { name: GZ.vollbildAria, exact: true });
    await expect(vollbild).toHaveCount(1);
    await expect(vollbild).toBeVisible();
    const k = await kasten(vollbild);
    const titel = await kasten(page.getByRole('heading', { level: 1 }));
    const naechstes = await kasten(page.locator('#gz-naechstes'));
    expect(k.y).toBeGreaterThan(titel.y);
    if (info.project.name === 'telefon') expect(k.y).toBeGreaterThan(naechstes.y + naechstes.height);
    else expect(k.y + k.height).toBeLessThan(naechstes.y);
  });

  test('Mein Ort mit Gießen: Auswahl so breit wie die Tabelle, Kopf und Zellen bündig, Gradzahl im Kreis (G-2, G-3)', async ({ page }) => {
    await page.goto('/gebetszeiten');
    await waehleReiter(page.getByRole('tab', { name: ORT.tab }));
    await page.getByRole('button', { name: ORT.ortWaehlen }).click();
    await page.getByLabel(ORT.ortLabel).selectOption('Gießen');
    await expect(page.getByRole('heading', { name: ORT.zeitenFuer.replace('{ort}', 'Gießen') })).toBeVisible();
    const tabelle = page.getByRole('table');
    const auswahl = await kasten(page.getByLabel(ORT.ortLabel));
    const t = await kasten(tabelle);
    expect(Math.abs(auswahl.width - t.width)).toBeLessThanOrEqual(1);
    // Textanfang des Spaltenkopfs „Gebet“ und der ersten Zeile liegen gleich weit links
    const anfang = (l: Locator) => l.evaluate((e) => e.getBoundingClientRect().left + parseFloat(getComputedStyle(e).paddingLeft));
    const kopf = await anfang(tabelle.getByRole('columnheader').first());
    const zeile = await anfang(tabelle.getByRole('rowheader').first());
    expect(Math.abs(kopf - zeile)).toBeLessThanOrEqual(1);
    const kompass = page.getByRole('img', { name: /Qibla/ });
    await expect(kompass).toContainText('°');
  });
});

test.describe('Projekte', () => {
  test('kein Text läuft über eine Kennzahl-Kachel hinaus (PR-1)', async ({ page }) => {
    await page.goto('/projekte');
    // Kacheln gibt es nur für genannte Werte. Das Jahr der Fertigstellung ist im Beispielbestand keine Kachel mehr, sondern steht
    // als Mauer im Seitenkopf: Ihre Schrift darf nicht am Rand abgeschnitten sein. Dazu die großen Jahre der Meilensteine.
    const mauer = page.locator('main .ziegelwand').first();
    await expect(mauer).toBeVisible();
    // Beim Laden setzen sich die oberen Lagen von außen: gemessen wird die fertige Mauer
    await expect
      .poll(() => mauer.evaluate((m) => m.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length))
      .toBe(0);
    const schrift = await mauer.evaluate((m) => {
      const wand = m.getBoundingClientRect();
      const steine = [...m.querySelectorAll('.ziegel-glasur')].map((s) => s.getBoundingClientRect());
      return {
        steine: steine.length,
        draussen: steine.filter((r) => r.left < wand.left - 0.5 || r.right > Math.min(wand.right, innerWidth) + 0.5).length,
      };
    });
    expect(schrift.steine).toBeGreaterThan(0);
    expect(schrift.draussen).toBe(0);
    const werte = page.locator('main dl dd, #meilensteine .zeit');
    expect(await werte.count()).toBeGreaterThan(1);
    await expect(werte.first()).not.toHaveText('');
    const ueber = await werte.evaluateAll(
      (els) =>
        els.filter((e) => {
          const kachel = e.parentElement!.getBoundingClientRect();
          const r = e.getBoundingClientRect();
          return e.scrollWidth > e.clientWidth + 1 || r.right > kachel.right + 0.5;
        }).length,
    );
    expect(ueber).toBe(0);
  });

  test('keine Platzhalter „[…]“ im Inhalt: fehlende Angaben entfallen (PR-3, Vorstellung 23.11.2026)', async ({ page }) => {
    await page.goto('/projekte');
    const frei = await page.locator('main').evaluate((main) => {
      const funde: string[] = [];
      const gang = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      for (let n = gang.nextNode(); n; n = gang.nextNode()) {
        const eltern = n.parentElement;
        if (!eltern || eltern.closest('script, style, template')) continue;
        if (/\[[^\]]+\]/.test(n.textContent ?? '')) funde.push(n.textContent ?? '');
      }
      return funde;
    });
    expect(frei).toEqual([]);
    // Nichts ist mehr als Platzhalter gekennzeichnet, und es bleibt keine leere Kachel oder Überschrift zurück
    await expect(page.locator('main [data-platzhalter]')).toHaveCount(0);
    const leer = await page
      .locator('main')
      .evaluate(
        (main) =>
          [...main.querySelectorAll('h2, h3, dt, dd')].filter(
            (e) => !e.closest('[aria-hidden="true"]') && (e.textContent ?? '').trim() === '',
          ).length,
      );
    expect(leer).toBe(0);
    // Ohne Bankverbindung: ein Satz und ein einziger Weg, „Jetzt spenden“ zur Seite „Spenden“ (Welle 25)
    const aufruf = page.getByRole('region', { name: PR.unterstuetzen.titel, exact: true });
    await expect(aufruf.locator('#spendenkonto')).toContainText(PR.spenden.aufAnfrage);
    await expect(aufruf.getByRole('link')).toHaveCount(1);
    await expect(aufruf.getByRole('link', { name: new RegExp(`^${PR.spenden.jetzt}`) })).toHaveAttribute('href', '/spenden');
  });

  test('Meilensteine: am Tablet hochkant stehen zwei zugleich unter der Bühne; durch die offene Tür geht es hinein (Welle 25)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto('/projekte');
    const schritte = page.locator('.bau-schritt');
    const buehne = page.locator('.bau-buehne');
    for (const i of [1, 2, 3, 4]) {
      // Der Titel steht gleich unter der Bühne: Der nächste ist dann auch ganz zu sehen
      await schritte.nth(i).evaluate((e) => {
        const unten = document.querySelector('.bau-buehne')!.getBoundingClientRect().height;
        scrollBy({ top: e.getBoundingClientRect().top - unten - 60, behavior: 'instant' });
      });
      const kante = await buehne.evaluate((b) => b.getBoundingClientRect().bottom);
      for (const k of [i, i + 1]) {
        const titel = (await schritte.nth(k).getByRole('heading').boundingBox())!;
        expect(titel.y, `Meilenstein ${k + 1}`).toBeGreaterThanOrEqual(kante);
        expect(titel.y + titel.height, `Meilenstein ${k + 1}`).toBeLessThanOrEqual(1180);
      }
    }
    const einlass = page.locator('.bau-einlass');
    await expect(einlass.getByRole('link', { name: PR.einlass.besuch })).toHaveAttribute('href', '/kontakt');
    await einlass.getByRole('link').first().click();
    await expect(page).toHaveURL(/\/moschee-entdecken$/);
  });

  test('fertiggestellt: Name und Status im ersten Bildschirm, „Abgeschlossen“ nur für Screenreader (PR-4, PR-5)', async ({ page }) => {
    await page.goto('/projekte');
    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toHaveText(PR.kopf.titelFertig.replace('{name}', 'Neue Fatih-Moschee'));
    await expect(page.getByRole('heading', { level: 2, name: PR.bezeichnungen.dasProjekt, exact: true })).toBeVisible();
    const fenster = page.viewportSize()?.height ?? 0;
    const oben = await page
      .getByText(PR.status.fertiggestellt, { exact: true })
      .evaluateAll((els) => Math.min(...els.map((e) => e.getBoundingClientRect().bottom)));
    expect((await h1.boundingBox())?.y ?? fenster).toBeLessThan(fenster);
    expect(oben).toBeLessThanOrEqual(fenster);
    // Runde 3: „Fertiggestellt“ nur einmal, neben der Kennung (PF-6); Achtstern mit Haken vor dem Titel auch bei 390 (PF-7)
    await expect(page.getByText(PR.status.fertiggestellt, { exact: true })).toHaveCount(1);
    const marke = await h1.evaluate((e) => {
      const z = e.parentElement?.querySelector('span[aria-hidden]')?.getBoundingClientRect();
      return z ? { breite: z.width, links: z.right <= e.getBoundingClientRect().left } : null;
    });
    expect(marke?.links).toBe(true);
    expect(marke?.breite ?? 0).toBeGreaterThanOrEqual(40);
    const stand = PR.meilenstein.stand.replace('{erledigt}', '6').replace('{gesamt}', '6');
    await expect(page.getByText(stand, { exact: true })).toBeVisible();
    const sichtbar = await page
      .getByText(PR.meilenstein.abgeschlossen, { exact: true })
      .evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 1 && e.getBoundingClientRect().height > 1).length);
    expect(sichtbar).toBe(0);
    await expect(page.getByText(PR.meilenstein.abgeschlossen, { exact: true })).toHaveCount(6);
  });

  test('Meilensteine: alle Zeilen gleich gebaut, Titel bündig (PR-2)', async ({ page }) => {
    await page.goto('/projekte');
    const bereich = page.getByRole('region', { name: PR.bezeichnungen.meilensteine });
    const titel = bereich.locator('ol').last().locator('li h3');
    const anzahl = await titel.count();
    expect(anzahl).toBeGreaterThan(0);
    const links = await titel.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    expect(new Set(links).size).toBe(1);
  });
});
