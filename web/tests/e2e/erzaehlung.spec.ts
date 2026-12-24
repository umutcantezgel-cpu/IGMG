import { expect, test } from '@playwright/test';
import de from '../../messages/de.json';
import projekte from '../../messages/bereiche/projekte.json';
import { istRamadan } from '../../src/lib/gebetszeiten/hijri';
import { berlinerDatum } from '../../src/lib/gebetszeiten/naechstes';

/**
 * E2E Erzählansichten (Paket H-B09, Vorführpfad Station 1): Startseite mit „Unsere neue Moschee – eröffnet“ und
 * Bühne mit nächstem Gebet bzw. Fastentag (B-06/B-20), Über uns mit der Eröffnung als letzter Station (B-07), Cüz-Ring mit Staffel
 * ≤ 8 (K-007), keine Mondsichel in Leiste und Gebetszeiten (MN-27). Texte aus messages, Inhalte aus den Seeds.
 * Die E2E-Umgebung läuft als Produktion: Der Schalter `ramadan_vorschau` ist aus, es gibt keinen Vorschau-Knopf.
 */
const START = de.start;
const LEISTE = de.leiste;

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    try {
      window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1');
    } catch {
      // Kein Speicher verfügbar: der Hinweis bleibt sichtbar.
    }
  });
});

test.describe('Startseite', () => {
  test('„Unsere neue Moschee ist eröffnet“: Name aus dem Seiteninhalt, Bildfläche ohne Foto, kein Platzhalter, Wege zu Projekt und Geschichte', async ({
    page,
  }) => {
    await page.goto('/');
    const abschnitt = page.getByRole('region', { name: START.moschee.titel });
    await expect(abschnitt).toBeVisible();
    await expect(abschnitt).toContainText('Neue Fatih-Moschee');
    await expect(abschnitt).toContainText(projekte.de.projekte.status.fertiggestellt);
    // Eröffnungsdatum und Ort sind Platzhalter der Gemeinde (MN-08): Sätze damit erscheinen nicht (ADR 0050 Nr. 7) – es
    // steht der allgemeine Satz. Statt eines Fotos die Bildfläche mit dem Markenmotiv, kein echtes Bild.
    expect(await abschnitt.innerText()).not.toMatch(/\[[^\]]+\]/);
    await expect(abschnitt).toContainText(START.moschee.text);
    await expect(abschnitt.locator('[data-bildflaeche]')).toBeVisible();
    await expect(abschnitt.locator('img')).toHaveCount(0);
    await expect(abschnitt.getByRole('link', { name: START.moschee.projekt })).toHaveAttribute('href', '/projekte');
    await expect(abschnitt.getByRole('link', { name: START.moschee.geschichte })).toHaveAttribute('href', '/ueber-uns');
  });

  test('Bühne nach dem Datum: im Ramadan zählt sie bis Iftar oder Imsak, sonst bis zum nächsten Gebet (Telefon: die sechs Zeiten)', async ({
    page,
  }, info) => {
    await page.goto('/');
    const buehne = page.getByRole('region', { name: START.titel });
    if (istRamadan(berlinerDatum(new Date()))) {
      await expect(buehne.getByRole('link', { name: START.fasten.ramadan })).toHaveAttribute('href', '/ramadan');
      // Am Telefon vor dem Tor: Iftar oder Imsak und ein Stern je Tag des Monats; am letzten Abend bleibt die Zeile leer
      if (info.project.name === 'telefon' && istRamadan(berlinerDatum(new Date(Date.now() + 86_400_000)))) {
        const sterne = buehne.locator('.fasten-punkte > span');
        await expect(sterne.first()).toBeVisible();
        expect([29, 30]).toContain(await sterne.count());
      }
    } else if (info.project.name === 'telefon') {
      await expect(buehne.locator('#buehne-gebet').getByRole('list', { name: LEISTE.listeHeute }).getByRole('listitem')).toHaveCount(6);
      await expect(buehne.getByRole('link', { name: de.kopf.gebetszeiten, exact: true })).toHaveAttribute('href', '/gebetszeiten');
    } else {
      await expect(buehne.getByText(LEISTE.naechstes, { exact: true })).toBeVisible();
      await expect(buehne.getByRole('link', { name: LEISTE.alle })).toHaveAttribute('href', '/gebetszeiten');
    }
  });

  test('Ramadan-Vorschau nur mit Schalter: der Knopf zeigt den Fastentag und führt zurück', async ({ page }) => {
    await page.goto('/');
    const buehne = page.getByRole('region', { name: START.titel });
    const knopf = buehne.getByRole('button', { name: START.fasten.zeigen });
    // Produktion ohne `ramadan_vorschau` oder echter Ramadan: kein Knopf (die Regel selbst prüft tests/unit/startbogen.test.ts)
    if ((await knopf.count()) === 0 || istRamadan(berlinerDatum(new Date()))) return;
    // Vor der Hydrierung bleibt ein Klick wirkungslos
    await expect(async () => {
      await knopf.click({ timeout: 2000 });
      await expect(buehne.getByText(START.fasten.vorschauHinweis)).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 30_000 });
    await expect(buehne.getByRole('link', { name: START.fasten.ramadan })).toHaveAttribute('href', '/ramadan');
    await buehne.getByRole('button', { name: START.fasten.zurueck }).click();
    await expect(buehne.getByText(START.fasten.vorschauHinweis)).toBeHidden();
    await expect(knopf).toBeVisible();
  });
});

test.describe('Über uns: Weg der Gemeinde (B-07 mit Eröffnung)', () => {
  test('die letzte Station ist die Eröffnung der neuen Fatih-Moschee', async ({ page }) => {
    await page.goto('/ueber-uns');
    const stationen = page.locator('section[aria-labelledby="ueber-reise"] ol > li');
    expect(await stationen.count()).toBeGreaterThanOrEqual(5);
    await expect(stationen.last().getByRole('heading', { level: 3 })).toContainText('Eröffnung der neuen Fatih-Moschee');
  });
});

test.describe('Quran: Sternwand der Cüz (ADR 0055)', () => {
  test('30 Sterne, jeder öffnet seinen Cüz', async ({ page }) => {
    await page.goto('/quran');
    const sterne = page.locator('#cuz ol a');
    await expect(sterne).toHaveCount(30);
    await expect(sterne.last()).toHaveAttribute('href', '/quran/cuz/30');
  });
});

test.describe('Keine Mondsichel (MN-27)', () => {
  for (const pfad of ['/', '/gebetszeiten']) {
    test(`${pfad}: Imsak und Yatsı mit Nachtzeichen, kein Lucide-Mond`, async ({ page }) => {
      await page.goto(pfad);
      await expect(page.locator('svg.lucide-moon, svg[class*="lucide-moon"]')).toHaveCount(0);
    });
  }
});
