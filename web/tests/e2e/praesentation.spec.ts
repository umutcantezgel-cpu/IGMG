import { expect, test } from '@playwright/test';
import texte from '../../messages/bereiche/praesentation.json';
import { ablauf, PRAESENTATION_SPRACHEN } from '../../src/lib/praesentation/drehbuch';

/**
 * E2E Selbstpräsentation (ADR 0053): Jedes Ziel des Drehbuchs gibt es auf seiner Seite (sonst spräche die Stimme ohne
 * Hervorhebung), und der Spieler startet, zeigt Untertitel, springt, hält an und endet. Läuft mit Datenbank, also ohne
 * Testzugang: die Szenen „Verwaltung“ und „Unterricht“ entfallen (sie prüft der Durchlauf auf der Testadresse, Bericht).
 */

const T = texte.de.praesentation;

test.describe('Ziele des Drehbuchs', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'einmal genügt (Desktop)'));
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

  test('nicht für Suchmaschinen', async ({ page }) => {
    await page.goto('/praesentation');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });
});
