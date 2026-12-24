import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import elifbe from '../../messages/bereiche/elifbe.json';
import lernen from '../../messages/bereiche/lernen.json';
import { BUCHSTABEN, zeichen } from '../../src/lib/elifbe/alphabet';
import glyphen from '../../src/lib/elifbe/glyphen.json';
import { BLATT, legeAb, leeresBlatt, satz } from '../../src/lib/elifbe/karalama';

/**
 * E2E Elifbe und Lernen (H-E01…E03): Übung lösen (B-18: richtig → Stern füllt sich, falsch → Farbe und Text ohne
 * Bewegung, Fortschritt nur lokal), Schreibweg (B-17: ≤ 1,6 s, „Nochmal“ startet neu; reduzierte Bewegung zeigt den
 * Endzustand mit nummerierten Zugpfeilen), Silbentafel und Lernweg. Texte aus messages/bereiche/{elifbe,lernen}.json.
 */

const T = elifbe.de.elifbe;
const FORTSCHRITT = 'igmg-elifbe-fortschritt';
const UEBUNGSBLATT = 'igmg-elifbe-blatt';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    try {
      window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1');
    } catch {
      // Kein Speicher verfügbar: der Hinweis bleibt sichtbar.
    }
  });
});

function frage(page: Page) {
  return page.locator('section[aria-labelledby="ueben-frage"]');
}

/** Startet „Erkennen“ und liefert den Elifbâ-Namen des gezeigten Buchstabens. */
async function starteErkennen(page: Page): Promise<string> {
  await page.goto('/elifbe/ueben');
  await page.getByRole('button', { name: new RegExp(`^${T.ueben.erkennen}`) }).click();
  await expect(frage(page).getByRole('heading', { name: T.ueben.frageErkennen })).toBeVisible();
  const gezeigt = (await frage(page).locator('p[lang="ar"]').innerText()).trim();
  const b = BUCHSTABEN.find((x) => zeichen(x) === gezeigt);
  expect(b, `unbekanntes Zeichen ${gezeigt}`).toBeDefined();
  return b!.elifbe;
}

test.describe('Übungen', () => {
  test('richtige Antwort: Stern füllt sich, Rückmeldung, Fokus auf „Weiter“, Fortschritt nur im Browser', async ({ page }) => {
    const name = await starteErkennen(page);
    await frage(page).getByRole('button', { name, exact: true }).click();
    await expect(frage(page).getByRole('status')).toHaveText(T.ueben.richtig);
    await expect(frage(page).locator('.stern-fuellt')).toHaveCount(1);
    await expect(frage(page).getByRole('button', { name: T.ueben.weiter, exact: true })).toBeFocused();
    const gespeichert = await page.evaluate((k) => window.localStorage.getItem(k), FORTSCHRITT);
    const slug = BUCHSTABEN.find((b) => b.elifbe === name)!.slug;
    expect(JSON.parse(gespeichert ?? '{}')).toMatchObject({ version: 1, buchstaben: { [slug]: 1 } });
    const cookies = await page.context().cookies();
    expect(cookies).toEqual([]);
  });

  test('falsche Antwort: Farbe und Text, ohne Bewegung, ohne Stern', async ({ page }) => {
    const name = await starteErkennen(page);
    const falsch = frage(page)
      .locator('.grid button')
      .filter({ hasNotText: new RegExp(`^${name}$`) })
      .first();
    await falsch.click();
    await expect(frage(page).getByRole('status')).toContainText(name);
    await expect(falsch).toHaveClass(/border-fehler/);
    await expect(frage(page).locator('.stern-fuellt')).toHaveCount(0);
    // Nur Farbübergänge (CSS-Transitions), keine Bewegungs-Animation
    const bewegungen = await frage(page).evaluate(
      (el) => el.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation).length,
    );
    expect(bewegungen).toBe(0);
  });

  test('eine ganze Runde endet mit dem Abschluss und „Noch eine Runde“', async ({ page }) => {
    await page.goto('/elifbe/ueben');
    await page.getByRole('button', { name: new RegExp(`^${T.ueben.lesen}`) }).click();
    for (let i = 0; i < 8; i++) {
      await frage(page).locator('.grid button').first().click();
      await frage(page).getByRole('button', { name: T.ueben.weiter, exact: true }).click();
    }
    await expect(page.getByRole('heading', { name: T.ueben.fertigTitel })).toBeVisible();
    await expect(page.getByRole('button', { name: T.ueben.nochEineRunde })).toBeVisible();
  });

  test('Lektion 1, „Jetzt üben“: acht Silben mit Fatha, danach führt der Hauptknopf zur Lektion 2 (Welle 26)', async ({ page }) => {
    await page.goto('/elifbe/lektion/1');
    await page.getByRole('link', { name: T.lektion.ueben }).click();
    await expect(page).toHaveURL(/\/elifbe\/ueben#lektion-1$/);
    await expect(page.getByText(T.ueben.lektionZeile.replace('{nr}', '1').replace('{titel}', T.lektionen.fatha.titel))).toBeVisible();
    const gesehen = new Set<string>();
    for (let i = 0; i < 8; i++) {
      // U+064E: das Lesezeichen dieser Lektion
      const silbe = (await frage(page).locator('p[lang="ar"]').textContent()) ?? '';
      expect(silbe).toMatch(/^.\u064e$/u);
      gesehen.add(silbe);
      await frage(page).locator('.grid button').first().click();
      await frage(page).getByRole('button', { name: T.ueben.weiter, exact: true }).click();
    }
    expect(gesehen.size).toBe(8);
    await expect(page.getByRole('button', { name: T.ueben.nochEineRunde })).toBeVisible();
    await page.getByRole('link', { name: new RegExp(`^${T.ueben.weiterLektion.replace('{nr}', '2')}`) }).click();
    await expect(page).toHaveURL(/\/elifbe\/lektion\/2$/);
    await expect(page.getByRole('heading', { level: 1, name: T.lektionen.kasra.titel })).toBeVisible();
  });
});

/** Fährt den gezeigten Zug nach (aus der Geometrie des Pfads, in Bildschirmkoordinaten) */
async function spureNach(page: Page) {
  const punkte = await page.locator('.karalama-feld path.stroke-gruen-700').evaluate((p: SVGPathElement) => {
    const m = p.getScreenCTM()!;
    const l = p.getTotalLength();
    return Array.from({ length: 30 }, (_, i) => {
      const q = p.getPointAtLength((l * i) / 29);
      const s = new DOMPoint(q.x, q.y).matrixTransform(m);
      return [s.x, s.y] as const;
    });
  });
  await page.mouse.move(punkte[0]![0], punkte[0]![1]);
  await page.mouse.down();
  for (const [x, y] of punkte.slice(1)) await page.mouse.move(x, y, { steps: 2 });
  await page.mouse.up();
}

/** Volles Übungsblatt aus lauter Be, wie es die Seite selbst speichern würde */
function vollesBlatt(): string {
  const boxen = { be: glyphen.glyphen.be.box, mim: glyphen.glyphen.mim.box };
  const zug = [806, -376, 842, -222, 706, -94, 500, -50, 288, -48, 112, -132, 100, -246, 144, -316];
  let blatt = leeresBlatt();
  while (
    !satz(
      blatt.zeichen.map((z) => z.b),
      boxen,
    ).voll
  )
    blatt = legeAb(blatt, 'be', [zug]);
  return JSON.stringify(blatt);
}

test.describe('Übungsblatt (Karalama)', () => {
  const B = T.ueben.blatt;
  const nachspuren = (page: Page) => page.getByRole('button', { name: new RegExp(`^${T.ueben.nachspuren}`) });
  const zeile = (page: Page, nr: number) =>
    page.getByRole('img', { name: B.zeile.replace('{nr}', String(nr)).replace('{anzahl}', String(BLATT.zeilen)) });

  test('ein nachgespurter Buchstabe steht in der Zeile und bleibt auf dem Gerät, nichts davon geht hinaus', async ({ page }) => {
    await page.goto('/elifbe/ueben');
    await nachspuren(page).click();
    await expect(page.getByText(B.leer)).toBeVisible();
    const gesendet: string[] = [];
    page.on('request', (r) => {
      if (r.method() !== 'GET' || r.postData()) gesendet.push(`${r.method()} ${r.url()}`);
    });
    // Ein kurzer Strich am falschen Ort zählt nicht; das sagt die Übung auch beim zweiten Mal
    const feld = (await page.locator('.karalama-feld').boundingBox())!;
    for (let i = 0; i < 2; i++) {
      await page.mouse.move(feld.x + 12, feld.y + feld.height - 12);
      await page.mouse.down();
      await page.mouse.move(feld.x + 60, feld.y + feld.height - 12, { steps: 4 });
      await page.mouse.up();
      await expect(frage(page).getByRole('status')).toHaveText(T.ueben.spurNochmal);
    }
    await expect(page.locator('.karalama-verblasst')).toHaveCount(1);
    await expect(zeile(page, 1).locator('g[transform]')).toHaveCount(0);

    await spureNach(page);
    await expect(frage(page).getByRole('button', { name: T.ueben.weiter, exact: true })).toBeFocused();
    await expect(zeile(page, 1).locator('g[transform]')).toHaveCount(1);
    expect(gesendet).toEqual([]);

    await page.goto('/elifbe/ueben');
    await nachspuren(page).click();
    await expect(zeile(page, 1).locator('g[transform]')).toHaveCount(1);
    // „Fortschritt löschen“ nimmt auch das Blatt mit
    await page.getByRole('button', { name: T.ueben.vergessen }).click();
    await expect(page.getByText(B.leer)).toBeVisible();
    expect(await page.evaluate((k) => localStorage.getItem(k), UEBUNGSBLATT)).toBeNull();
  });

  test('am Tablet hochkant bleibt das Geschriebene stehen, wenn „Weiter“ erscheint', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto('/elifbe/ueben');
    await nachspuren(page).click();
    await expect(frage(page).getByRole('heading')).toBeFocused();
    await spureNach(page);
    const weiter = frage(page).getByRole('button', { name: T.ueben.weiter, exact: true });
    await expect(weiter).toBeFocused();
    // Bis das Rollen ruht
    await expect(async () => {
      const oben = await page.evaluate(() => scrollY);
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => scrollY)).toBe(oben);
    }).toPass();
    for (const teil of [page.locator('.karalama-feld'), zeile(page, 1), weiter]) await expect(teil).toBeInViewport({ ratio: 1 });
  });

  test('nur mit der Tastatur: „Zug für mich zeichnen“ schreibt einen Buchstaben, die Runde endet mit dem Blatt', async ({ page }) => {
    await page.goto('/elifbe/ueben');
    // Der Knopf steht schon vor dem Skript da: drücken, bis die Übung antwortet
    await expect(async () => {
      await nachspuren(page).press('Enter', { timeout: 500 });
      await expect(frage(page).getByRole('heading')).toBeFocused({ timeout: 2000 });
    }).toPass();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: B.zeichnen })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(zeile(page, 1).locator('g[transform]')).toHaveCount(1);
    await page.keyboard.press('Enter');
    for (let i = 1; i < 8; i++) {
      await expect(frage(page)).toContainText(T.ueben.aufgabe.replace('{nr}', String(i + 1)).replace('{anzahl}', '8'));
      await page.getByRole('button', { name: T.ueben.spurUeberspringen, exact: true }).press('Enter');
    }
    await expect(page.getByRole('heading', { name: T.ueben.fertigTitel })).toBeFocused();
    await expect(page.getByRole('img', { name: B.bild.replace('{anzahl}', '1') })).toBeVisible();
    await page.getByRole('button', { name: T.ueben.nochEineRunde }).press('Enter');
    await expect(zeile(page, 1).locator('g[transform]')).toHaveCount(1);
  });

  test('volles Blatt: Rahmen, Bild in 1240 × 1754, „Neues Blatt“ fragt erst nach', async ({ page }) => {
    const voll = vollesBlatt();
    await page.goto('/elifbe/ueben');
    await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [UEBUNGSBLATT, voll]);
    await nachspuren(page).click();
    const ansicht = page.getByRole('region', { name: B.voll });
    await expect(ansicht.getByRole('heading', { name: B.voll })).toBeFocused();
    await expect(ansicht.locator('.linie-zeichnet')).toHaveCount(3);
    const axe = await new AxeBuilder({ page }).include('.karalama-ansicht').analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);

    await ansicht.getByRole('button', { name: B.neu, exact: true }).click();
    await expect(ansicht.getByText(B.neuFrage)).toBeVisible();
    await ansicht.getByRole('button', { name: B.neuNein, exact: true }).click();
    await expect(ansicht.getByRole('button', { name: B.neu, exact: true })).toBeFocused();
    expect(await page.evaluate((k) => localStorage.getItem(k), UEBUNGSBLATT)).toBe(voll);

    const [datei] = await Promise.all([page.waitForEvent('download'), ansicht.getByRole('button', { name: B.sichern }).click()]);
    expect(datei.suggestedFilename()).toBe(`${B.dateiname}.png`);
    const png = readFileSync(await datei.path());
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([BLATT.b, BLATT.h]);

    // Gesichert: Jetzt geht es ohne Nachfrage weiter
    await ansicht.getByRole('button', { name: B.neu, exact: true }).click();
    await expect(page.getByText(B.leer)).toBeVisible();
    await expect(frage(page).getByRole('heading')).toBeFocused();
  });
});

test.describe('Schreibweg', () => {
  test('zeichnet sich in höchstens 1,6 s; „Nochmal schreiben“ startet die Züge neu', async ({ page }) => {
    await page.goto('/elifbe/buchstaben/be');
    const svg = page.locator('#schreibweg');
    await expect(svg).toBeVisible();
    await expect(svg).toHaveAttribute('aria-label', T.buchstabe.schreibwegBild.replace('{name}', 'Be'));
    const ende = await svg.evaluate((el) =>
      Math.max(
        ...[...el.querySelectorAll('.schreibweg-zug')].flatMap((z) =>
          z.getAnimations().map((a) => {
            const t = a.effect?.getComputedTiming();
            return Number(t?.delay ?? 0) + Number(t?.activeDuration ?? 0);
          }),
        ),
      ),
    );
    expect(ende).toBeGreaterThan(0);
    expect(ende).toBeLessThanOrEqual(1600);
    await page.waitForTimeout(1700);
    await page.getByRole('button', { name: T.buchstabe.nochmal }).click();
    const zeit = await svg.evaluate((el) => Number(el.querySelector('.schreibweg-zug')?.getAnimations()[0]?.currentTime ?? -1));
    expect(zeit).toBeGreaterThanOrEqual(0);
    expect(zeit).toBeLessThan(600);
    // Zugpfeile auf Wunsch
    await page.getByRole('button', { name: T.buchstabe.pfeile }).click();
    await expect(svg.locator('.schreibweg-pfeile')).toBeVisible();
  });

  test.describe('reduzierte Bewegung', () => {
    test.use({ reducedMotion: 'reduce' });

    test('zeigt den Endzustand mit nummerierten Zugpfeilen, ohne Animation', async ({ page }) => {
      await page.goto('/elifbe/buchstaben/be');
      const svg = page.locator('#schreibweg');
      await expect(svg.locator('.schreibweg-pfeile')).toBeVisible();
      await expect(svg.locator('.schreibweg-tinte')).toBeHidden();
      // Be: ein Hauptzug und ein Punkt → Nummern 1 und 2
      await expect(svg.locator('.schreibweg-pfeile text')).toHaveText(['1', '2']);
      const laufend = await page.evaluate(
        () => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'schreiben').length,
      );
      expect(laufend).toBe(0);
      await expect(page.getByRole('button', { name: T.buchstabe.nochmal })).toBeHidden();
    });
  });
});

test('Lektion 1: Silbentafel aller 29 Buchstaben aus Codepunkten, Lesereihen mit Umschrift', async ({ page }) => {
  const antwort = await page.goto('/elifbe/lektion/1');
  expect(antwort?.status()).toBe(200);
  const tafel = page.getByRole('list', { name: T.lektion.tafel.replace('{titel}', T.lektionen.fatha.titel) });
  await expect(tafel.getByRole('listitem')).toHaveCount(29);
  await expect(tafel).toContainText('ba');
  await page.getByText(T.lektion.umschriftZeigen).click();
  await expect(page.getByText(`${T.lektion.reihe.replace('{nr}', '1')}:`)).toBeVisible();
  expect((await page.goto('/elifbe/lektion/99'))?.status()).toBe(404);
});

test('/lernen: Lernweg mit fünf Stationen und Weg zum Elifbe', async ({ page }) => {
  await page.goto('/lernen');
  const weg = page.getByRole('list', { name: lernen.de.lernen.wegTitel });
  await expect(weg.getByRole('listitem')).toHaveCount(5);
  await weg.getByRole('link', { name: new RegExp(`^${lernen.de.lernen.elifbeLink}`) }).click();
  await expect(page).toHaveURL(/\/elifbe$/);
  await expect(page.getByRole('heading', { level: 1, name: T.titel })).toBeVisible();
});

test('/lernen: Die Ranke weiß, wo dieses Gerät steht (Elifbe, Lesestelle)', async ({ page }) => {
  await page.goto('/lernen');
  const l = lernen.de.lernen;
  const weg = page.getByRole('list', { name: l.wegTitel });
  await expect(weg.getByText(l.anfang, { exact: true })).toBeVisible();
  await page.evaluate(() => {
    localStorage.setItem('igmg-elifbe-fortschritt', JSON.stringify({ version: 1, buchstaben: { elif: 2, be: 1 } }));
    localStorage.setItem('igmg-quran-weiterlesen', JSON.stringify({ sure: 36, vers: 5 }));
  });
  await page.reload();
  await expect(weg.getByText(l.geuebt.replace('{anzahl}', '2'), { exact: true })).toBeVisible();
  await expect(weg.getByText(l.anfang, { exact: true })).toHaveCount(0);
  await expect(weg.getByRole('listitem').nth(2).getByRole('link')).toHaveAttribute('href', /\/quran\/36#v5$/);
});

// Sichtabnahme Z-04, Paket 1 (L-1, E-1…E-3): messbare Kriterien der Nachaufnahme
test('/lernen: Hifz ohne Link, mit Plakette „Folgt bald“ in Kartentextgröße (L-1)', async ({ page }) => {
  await page.goto('/lernen');
  const hifz = page.getByRole('list', { name: lernen.de.lernen.wegTitel }).getByRole('listitem').nth(3);
  await expect(hifz.getByRole('link')).toHaveCount(0);
  const plakette = hifz.getByText(lernen.de.lernen.bald, { exact: true });
  await expect(plakette).toBeVisible();
  expect(parseFloat(await plakette.evaluate((e) => getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);
});

test('Buchstabenseite: Formen groß mit Tatweel, Verwechslungsraster ohne leere Zelle, Pfeil zum nächsten immer rechts', async ({
  page,
}) => {
  await page.goto('/elifbe/buchstaben/be');
  // E-1: mindestens 64 px; Mitte mit Anschluss auf beiden Seiten (U+0640 aus dem Codepunkt)
  const zellen = page.locator('section[aria-labelledby="formen-titel"] td');
  await expect(zellen).toHaveCount(4);
  expect(parseFloat(await zellen.nth(2).evaluate((e) => getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(64);
  expect([...((await zellen.nth(2).textContent()) ?? '')].filter((z) => z.codePointAt(0) === 0x0640)).toHaveLength(2);
  // E-2: alle Karten gleich hoch; keine Reihe mit Lücke (Reihen voll oder mittig)
  const karten = await page
    .locator('section[aria-labelledby="aehnlich-titel"] ul > li')
    .evaluateAll((lis) =>
      lis
        .map((li) => li.getBoundingClientRect())
        .map((r) => ({ oben: Math.round(r.top), hoehe: Math.round(r.height), l: r.left, r: r.right })),
    );
  expect(new Set(karten.map((k) => k.hoehe)).size).toBe(1);
  const liste = await page.locator('section[aria-labelledby="aehnlich-titel"] ul').evaluate((u) => u.getBoundingClientRect());
  for (const oben of new Set(karten.map((k) => k.oben))) {
    const reihe = karten.filter((k) => k.oben === oben);
    const links = Math.min(...reihe.map((k) => k.l)) - liste.left;
    const rechts = liste.right - Math.max(...reihe.map((k) => k.r));
    expect(Math.abs(links - rechts)).toBeLessThanOrEqual(2);
  }
  // E-3: im Link „Nächster Buchstabe“ steht der Pfeil rechts vom Text
  const weiter = page.getByRole('link', { name: new RegExp(T.buchstabe.weiter) });
  const [pfeil, text] = await Promise.all([
    weiter.locator('svg').evaluate((e) => e.getBoundingClientRect().left),
    weiter.getByText(T.buchstabe.weiter).evaluate((e) => e.getBoundingClientRect().right),
  ]);
  expect(pfeil).toBeGreaterThan(text);
});

test('Buchstabenseiten: 29 statische Seiten mit Blättern; unbekannter Buchstabe 404', async ({ page }) => {
  await page.goto('/tr/elifba/harfler/cim');
  await expect(page.getByRole('heading', { level: 1, name: 'Cim' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await page.getByRole('link', { name: new RegExp(elifbe.tr.elifbe.buchstabe.weiter) }).click();
  await expect(page).toHaveURL(/\/tr\/elifba\/harfler\/ha$/);
  expect((await page.goto('/elifbe/buchstaben/gibt-es-nicht'))?.status()).toBe(404);
});

/** Dreht einen Ring mit den Pfeiltasten auf das genannte Zeichen */
async function drehe(page: Page, ring: string, name: string) {
  const gruppe = page.getByRole('radiogroup', { name: ring });
  const ziel = await gruppe
    .getByRole('radio')
    .evaluateAll(
      (alle, n) =>
        alle.findIndex((r) => r.closest('label')?.querySelector('.schloss-reihe-bild > :last-child')?.textContent === n) -
        alle.findIndex((r) => (r as HTMLInputElement).checked),
      name,
    );
  await gruppe.getByRole('radio', { checked: true }).focus();
  for (let i = 0; i < Math.abs(ziel); i++) await page.keyboard.press(ziel > 0 ? 'ArrowDown' : 'ArrowUp');
}

test('Lektion 4: Das Buchstabenschloss geht mit sechs Silben auf, die ganze Tafel bleibt darunter', async ({ page }) => {
  const S = T.lektion.schloss;
  await page.goto('/elifbe/lektion/4');
  const schloss = page.getByRole('region', { name: S.titel });
  await expect(schloss.getByRole('radiogroup', { name: S.buchstabe }).getByRole('radio')).toHaveCount(29);
  // Die Anfangsstellung ist nie gefragt: Der Riegel bleibt zu, und die Meldung nennt die eingestellte Silbe
  await schloss.getByRole('button', { name: S.aufschliessen }).click();
  await expect(schloss.getByRole('status')).toContainText('Das ist a.');
  for (let i = 1; i <= 6; i++) {
    const [buchstabe, zeichen] = ((await schloss.locator('.schloss-aufgabe > :last-child').textContent()) ?? '').split(' + ');
    await drehe(page, S.buchstabe, buchstabe!);
    await drehe(page, S.zeichen, zeichen!);
    await schloss.getByRole('button', { name: S.aufschliessen }).press('Enter');
    await expect(schloss.locator('.schloss-riegel > [data-offen]')).toHaveCount(i);
  }
  await expect(schloss.getByRole('heading', { name: S.fertigTitel })).toBeFocused();
  await expect(schloss.getByRole('listitem')).toHaveCount(6);
  // Auch mit reduzierter Bewegung kommt der Fokus zum Knopf zurück
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await schloss.getByRole('button', { name: S.zuschliessen }).click();
  await expect(schloss.getByRole('button', { name: S.aufschliessen })).toBeFocused();

  const tafel = page.getByRole('table', { name: T.lektion.tafel.replace('{titel}', T.lektionen.harakat.titel) });
  await expect(tafel).toBeHidden();
  await page.getByText(S.tafelZeigen).click();
  await expect(tafel.locator('tbody tr')).toHaveCount(29);
});
