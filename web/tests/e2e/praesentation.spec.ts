import { expect, test } from '@playwright/test';
import texte from '../../messages/bereiche/praesentation.json';
import { ablauf, PRAESENTATION_SPRACHEN } from '../../src/lib/praesentation/drehbuch';

/**
 * E2E Selbstpräsentation (ADR 0053): Jedes Ziel des Drehbuchs gibt es auf seiner Seite (sonst spräche die Stimme ohne
 * Hervorhebung), und der Spieler startet, zeigt Untertitel, springt, hält an und endet; Anfragen gehen nur an die eigene
 * Herkunft. Läuft mit Datenbank, also ohne Testzugang: Szenen und Schritte „nur Vorführung“ (Verwaltung, Unterricht,
 * Hinweis auf Beispieldaten) entfallen; sie prüft der Durchlauf im Vorführungsbau (Bericht).
 */

const T = texte.de.praesentation;

test.describe('Ziele des Drehbuchs', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop', 'einmal genügt (Desktop)');
    // Der Konzept-Hinweis sperrt sonst die Seite (die Regie setzt den Merker selbst, MUSTER 9)
    await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
  });
  test.setTimeout(180_000);

  for (const sprache of PRAESENTATION_SPRACHEN) {
    test(`${sprache}: jede Seite lädt, jedem Link lässt sich folgen, jedes Ziel ist da`, async ({ page }) => {
      for (const s of ablauf(sprache, { vorfuehrung: false })) {
        if (s.seite) {
          const antwort = await page.goto(s.seite);
          expect(antwort?.status(), `${s.id}: ${s.seite}`).toBe(200);
        }
        for (const selektor of s.oeffne) {
          const link = page.locator(selektor).first();
          await expect(link, `${s.id}: Link ${selektor}`).toBeAttached();
          const href = await link.getAttribute('href');
          // Ein Knopf ohne Adresse (Reiter) wird gedrückt, ein Link geladen – wie in der Regie
          if (href) expect((await page.goto(new URL(href, page.url()).href))?.status()).toBe(200);
          else await link.click();
        }
        if (s.ziel) await expect(page.locator(s.ziel).first(), `${s.id}: Ziel ${s.ziel}`).toBeAttached();
      }
    });
  }
});

test.describe('Spieler', () => {
  test('Start, Untertitel, Weiter, Anhalten, Beenden', async ({ page }) => {
    const schritte = ablauf('de', { vorfuehrung: false });
    const leiste = page.locator('[data-praesentation="leiste"]');
    await page.goto('/praesentation');
    await expect(page.getByRole('heading', { level: 1, name: T.start.titel })).toBeVisible();
    await expect(page.getByText(T.start.kiHinweis, { exact: false })).toBeVisible();

    await page.getByRole('button', { name: /^Deutsch/ }).click();
    // Die Startseite erscheint im Rahmen, der erste Satz als Untertitel
    await expect(page.frameLocator('iframe').locator('#hero-titel')).toBeVisible({ timeout: 30_000 });
    await expect(leiste.getByText(schritte[0].text)).toBeVisible();

    await page.mouse.move(200, 200);
    await page.getByRole('button', { name: T.spieler.weiter }).click();
    await expect(leiste.getByText(schritte[1].text)).toBeVisible();

    await page.keyboard.press('Space');
    await expect(page.getByText(T.spieler.angehalten, { exact: true })).toBeVisible();
    await page.keyboard.press('Space');
    await expect(page.getByText(T.spieler.angehalten, { exact: true })).toBeHidden();

    await page.mouse.move(220, 220);
    await page.getByRole('button', { name: T.spieler.beenden }).click();
    await expect(page.getByRole('heading', { level: 1, name: T.ende.titel })).toBeVisible();
    await page.getByRole('button', { name: T.ende.andereSprache }).click();
    await expect(page.getByRole('heading', { level: 1, name: T.start.titel })).toBeVisible();
  });

  test('angehalten in die Seite geklickt: Nach dem Fortsetzen mit der Maus wirken die Pfeiltasten wieder', async ({ page }) => {
    const schritte = ablauf('de', { vorfuehrung: false });
    const leiste = page.locator('[data-praesentation="leiste"]');
    const rahmen = page.frameLocator('iframe');
    await page.goto('/praesentation');
    await page.getByRole('button', { name: /^Deutsch/ }).click();
    await expect(rahmen.locator('#hero-titel')).toBeVisible({ timeout: 30_000 });
    await page.mouse.move(200, 200);
    await page.getByRole('button', { name: T.spieler.weiter }).click();
    await expect(leiste.getByText(schritte[1].text)).toBeVisible();

    await page.keyboard.press('Space');
    await expect(page.getByText(T.spieler.angehalten, { exact: true })).toBeVisible();
    // Angehalten darf man in die Seite klicken – der Tastaturfokus liegt danach im Rahmen
    await rahmen.locator('#hero-titel').click();
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('IFRAME');
    await page.getByRole('button', { name: T.spieler.fortsetzen }).click();
    await expect(page.getByText(T.spieler.angehalten, { exact: true })).toBeHidden();
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('IFRAME');
    // Zurück geht nur mit der Taste der Präsentation (von selbst läuft die Vorstellung nur vorwärts)
    await page.keyboard.press('ArrowLeft');
    await expect(leiste.getByText(schritte[0].text)).toBeVisible();
  });

  // Angehalten einen Seitenwechsel begonnen und fortgesetzt, bevor die neue Seite da ist (die Antwort ist hier künstlich
  // verzögert): Der Schritt beginnt auf seiner Seite neu, der begonnene Wechsel kommt nie an. Einmal als Link der Website
  // (clientseitig), einmal als abgeschicktes Formular (neues Dokument, `beforeunload`). Der alte Stand ohne Erkennung des
  // Beginns scheitert an beiden (gegengeprüft am 21.12.2026). Ohne Service Worker: Er stellte die Anfrage des Formulars
  // selbst, und `page.route` hielte sie nicht auf.
  test.describe('Seitenwechsel in der Pause', () => {
    test.use({ serviceWorkers: 'block' });
    for (const art of ['Link', 'Formular'] as const) {
      test(`angehalten ${art === 'Link' ? 'einem Link gefolgt' : 'ein Formular abgeschickt'}, sofort fortgesetzt: Der Satz beginnt auf seiner Seite neu`, async ({
        page,
      }) => {
        test.skip(test.info().project.name !== 'desktop', 'einmal genügt (Desktop)');
        const schritte = ablauf('de', { vorfuehrung: false });
        const leiste = page.locator('[data-praesentation="leiste"]');
        const rahmen = page.frameLocator('iframe');
        const pfadImRahmen = () =>
          new URL(
            page
              .frames()
              .find((f) => f.parentFrame() === page.mainFrame())
              ?.url() ?? 'about:blank',
          ).pathname;
        // Alles unter /gebetszeiten (Dokument, RSC, Vorabruf) antwortet erst nach 5 s
        let gehalten = 0;
        await page.route(
          (url) => url.pathname === '/gebetszeiten',
          async (route) => {
            gehalten += 1;
            await new Promise((fertig) => setTimeout(fertig, 5000));
            await route.continue().catch(() => undefined);
          },
        );
        await page.goto('/praesentation');
        await page.getByRole('button', { name: /^Deutsch/ }).click();
        await expect(rahmen.locator('#hero-titel')).toBeVisible({ timeout: 30_000 });
        await page.mouse.move(200, 200);
        await page.getByRole('button', { name: T.spieler.weiter }).click();
        await expect(leiste.getByText(schritte[1].text)).toBeVisible();
        await page.keyboard.press('Space');
        await expect(page.getByText(T.spieler.angehalten, { exact: true })).toBeVisible();

        if (art === 'Link') await rahmen.locator('a[href="/gebetszeiten"] >> visible=true').first().click({ noWaitAfter: true });
        else
          await rahmen.locator('body').evaluate((body) => {
            // POST bleibt ein Wechsel des Dokuments; ein GET-Formular kam im Versuch ohne die verzögerte Antwort schon vor dem Fortsetzen an
            const formular = Object.assign(body.ownerDocument.createElement('form'), { method: 'post', action: '/gebetszeiten' });
            body.append(formular);
            formular.submit();
          });
        await page.getByRole('button', { name: T.spieler.fortsetzen }).click();
        await expect(page.getByText(T.spieler.angehalten, { exact: true })).toBeHidden();

        // Neu begonnen: wieder der Satz des Schritts, auf der Startseite – auch nachdem die verzögerte Antwort da wäre
        await expect(leiste.getByText(schritte[1].text)).toBeVisible();
        await page.waitForTimeout(6500);
        expect(pfadImRahmen()).toBe('/');
        await expect(rahmen.locator('#hero-titel')).toBeVisible();
        expect(gehalten).toBeGreaterThan(0); // Die Verzögerung hat gegriffen
      });
    }
  });

  // Direktstart (Assistent der Startseite, ADR 0053 Nr. 9): Ob Chromium ohne Klick davor Ton abspielt, entscheidet es
  // selbst (meist nicht). Beide Wege sind richtig: sofort mit Ton – oder die gewählte Sprache im Startbild, mit der Bitte
  // um einen Klick. Stumm startet die Vorstellung nie; die Adresse verliert `?start`.
  test('Direktstart: sofort mit Ton oder gewählte Sprache im Fokus, nie stumm', async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop', 'einmal genügt (Desktop)');
    const schritte = ablauf('tr', { vorfuehrung: false });
    const rahmen = page.frameLocator('iframe');
    await page.goto('/praesentation?start=tr');
    const bitte = page.getByText(T.start.klick);
    await expect(bitte.or(page.getByText(schritte[0].text))).toBeVisible({ timeout: 30_000 });
    await expect(page).toHaveURL(/\/praesentation$/);
    if (await bitte.isVisible()) {
      await expect(page.getByRole('button', { name: /^Türkçe/ })).toBeFocused();
      await expect(page.locator('audio')).toHaveJSProperty('paused', true);
      await page.keyboard.press('Enter');
      await expect(rahmen.locator('#hero-titel')).toBeVisible({ timeout: 30_000 });
    }
    await expect(page.getByText(schritte[0].text)).toBeVisible();
    await expect(page.locator('audio')).toHaveJSProperty('paused', false);
    await expect(page.locator('audio')).toHaveJSProperty('volume', 1);
  });

  test('türkische Startseite, türkische Vorstellung', async ({ page }) => {
    const tr = texte.tr.praesentation;
    const schritte = ablauf('tr', { vorfuehrung: false });
    await page.goto('/tr/praesentation');
    await expect(page.getByRole('heading', { level: 1, name: tr.start.titel })).toBeVisible();
    await page.getByRole('button', { name: /^Türkçe/ }).click();
    await expect(page.frameLocator('iframe').locator('#hero-titel')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(schritte[0].text)).toBeVisible();
    await expect(page.getByText(tr.spieler.kiMarke, { exact: true })).toBeVisible();
  });

  test('lädt nichts von fremden Herkünften und setzt keine Cookies (K-14), auch nicht im Rahmen', async ({ page, context }) => {
    // Die Datenschutz-E2E besucht nur Seiten mit Kopf und Fuß der Website; die Präsentation prüft sich hier selbst:
    // Startbild, Start, einige Seitenwechsel im Rahmen. page.on('request') sieht auch die Anfragen des iframes.
    const fremd: string[] = [];
    let herkunft = '';
    page.on('request', (anfrage) => {
      const url = anfrage.url();
      if (url.startsWith('data:') || url.startsWith('blob:')) return;
      if (herkunft && new URL(url).origin !== herkunft) fremd.push(url);
    });
    await page.goto('/praesentation');
    herkunft = new URL(page.url()).origin;
    await page.getByRole('button', { name: /^Deutsch/ }).click();
    await expect(page.frameLocator('iframe').locator('#hero-titel')).toBeVisible({ timeout: 30_000 });
    const schritte = ablauf('de', { vorfuehrung: false });
    const leiste = page.locator('[data-praesentation="leiste"]');
    // bis in die Szene Gebetszeiten (Seitenwechsel im Rahmen, Ton der ersten Sätze)
    const bis = schritte.findIndex((s) => s.seite?.includes('gebetszeiten'));
    for (let i = 1; i <= bis; i++) {
      await page.mouse.move(200 + i, 200);
      await page.getByRole('button', { name: T.spieler.weiter }).click();
      await expect(leiste.getByText(schritte[i].text)).toBeVisible();
    }
    await expect(page.frameLocator('iframe').locator('#gz-naechstes')).toBeAttached({ timeout: 30_000 });
    await page.waitForLoadState('networkidle');
    expect(fremd, 'Anfragen an fremde Herkünfte').toEqual([]);
    expect(await context.cookies(), 'Cookies ohne Testzugang').toEqual([]);
  });

  test('nicht für Suchmaschinen', async ({ page }) => {
    await page.goto('/praesentation');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });
});
