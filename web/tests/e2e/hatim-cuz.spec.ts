import { randomBytes } from 'node:crypto';
import { AxeBuilder } from '@axe-core/playwright';
import { expect as basisExpect, test, type Locator, type Page } from '@playwright/test';
import texte from '../../messages/bereiche/hatim.json';
import { beispielkonten, kindAnmelden } from './hilfen/gemeinde';
import { angemeldetesKonto } from './hilfen/konto';
import { istVorfuehrung, testzugang } from './hilfen/vorfuehrung';

const expect = basisExpect.configure({ timeout: 15_000 });

/**
 * Cüz übernehmen in „Mein Bereich“ (Schalter `hatim`: `FUNKTION_HATIM=an`): nehmen → öffentlich ist einer weniger frei → jemand
 * anderes tippt auf dasselbe Bett → drei sind genug → gelesen, rückgängig, zurückgeben → dasselbe ohne Skript. Läuft mit frischen
 * Konten und eigener Hatim, in der Vorführung mit dem Testzugang und der Beispiel-Hatim. Nur Desktop (Anmelde-Ratenlimit); das erste
 * Konto sieht dabei die Fassung fürs Telefon.
 */
const h = texte.de.hatim;
const b = h.bereich;
const satz = (s: string, nr: number) => s.replace('{nr}', String(nr));

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Abläufe mit Konto nur einmal je Lauf');
  test.skip((await page.goto('/hatim'))?.status() === 404, 'Funktion „hatim“ ist aus');
});

/** Zwei angemeldete Seiten und der Titel der Hatim, um die es geht */
async function vorbereiten(ich: Page, sie: Page): Promise<string> {
  if (await istVorfuehrung(ich)) {
    await testzugang(ich, 'eltern');
    await testzugang(sie, 'lehrkraft');
    return '[Beispiel] Gemeinsame Hatim';
  }
  await angemeldetesKonto(ich);
  await angemeldetesKonto(sie, 'redaktion');
  const titel = `Testhatim ${randomBytes(3).toString('hex')}`;
  await ich.goto('/verwaltung/hatim/neu');
  await ich
    .getByLabel(/^Titel/)
    .first()
    .fill(titel);
  await ich.getByRole('button', { name: 'Hatim anlegen' }).click();
  await ich.getByRole('button', { name: 'Veröffentlichen' }).click();
  await expect(ich.getByText('Veröffentlicht', { exact: true }).first()).toBeVisible();
  return titel;
}

const kasten = (page: Page, titel: string) => page.getByRole('region', { name: titel }).filter({ visible: true });
const ansage = (k: Locator) => k.getByRole('status');
const nimm = (k: Locator, nr: number) => k.getByRole('button', { name: satz(b.uebernehmen, nr), exact: true });
const freie = async (k: Locator) =>
  (await k.locator('button[value^="nimm-"]').evaluateAll((l) => l.map((e) => Number(e.getAttribute('value')!.slice(5))))) as number[];

/** Alles zurückgeben, was dieses Konto gerade liest (auch Reste eines abgebrochenen Laufs) */
async function leeren(k: Locator) {
  const knopf = k.locator('button[value^="zurueck-"]').filter({ visible: true });
  while (await knopf.count()) {
    const nr = Number((await knopf.first().getAttribute('value'))!.slice(8));
    await k.page().waitForTimeout(700); // Schutz vor dem Doppeltipp
    await knopf.first().click();
    await expect(nimm(k, nr)).toBeVisible();
  }
}

/** Freie Cüz, wie sie öffentlich auf /hatim stehen */
async function oeffentlichFrei(page: Page, titel: string): Promise<number> {
  const html = await (await page.request.get('/hatim')).text();
  return Number(new RegExp(`${titel.replace(/[[\]]/g, '\\$&')}“: \\d+ von 30 Cüz gelesen, \\d+ übernommen, (\\d+) frei`).exec(html)?.[1]);
}

test('Cüz nehmen, lesen melden, zurückgeben; belegt und Grenze haben ihren Satz', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const andere = await browser.newContext();
  const sie = await andere.newPage();
  const titel = await vorbereiten(page, sie);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mein-bereich/hatim');
  const ich = kasten(page, titel);
  await leeren(ich);
  const vorher = await oeffentlichFrei(page, titel);
  const [erster, zweiter, dritter, vierter] = await freie(ich);

  // Sie hat die Seite schon offen und sieht das Bett noch frei
  await sie.goto('/mein-bereich/hatim');
  await expect(nimm(kasten(sie, titel), erster)).toBeVisible();

  // Reißt das Netz mitten im Tipp ab, bleibt der Kasten stehen und sagt es; der nächste Tipp gelingt
  await page.route('**/*', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback()));
  await nimm(ich, erster).click();
  await expect(ansage(ich)).toHaveText(b.fehler);
  await page.unroute('**/*');
  await nimm(ich, erster).click();
  await expect(ansage(ich)).toHaveText(satz(b.uebernommen, erster));
  await expect(ich.getByRole('link', { name: satz(b.lesen, erster) })).toHaveAttribute('href', `/quran/cuz/${erster}`);
  await expect.poll(() => oeffentlichFrei(page, titel)).toBe(vorher - 1);

  await nimm(kasten(sie, titel), erster).click();
  await expect(ansage(kasten(sie, titel))).toHaveText(b.vergeben);
  await expect(nimm(kasten(sie, titel), erster)).toHaveCount(0);
  await andere.close();

  await nimm(ich, zweiter).click();
  await nimm(ich, dritter).click();
  await nimm(ich, vierter).click();
  await expect(ansage(ich)).toHaveText(b.grenze);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);

  // Nach dem Neuladen gehört alles noch mir; am Telefon steht nur der gewählte auf dem Blatt
  await page.reload();
  await ich.getByRole('button', { name: satz(b.uebernommen, zweiter), exact: true }).click();
  await expect(ich.getByRole('link', { name: satz(b.lesen, zweiter) })).toBeFocused();
  await expect(ich.getByRole('link', { name: satz(b.lesen, erster) })).toBeHidden();

  const zahl = Number(/^(\d+)\/30/.exec(await ich.getByText(/^\d+\/30/).innerText())![1]);
  await page.waitForTimeout(700);
  await ich.getByRole('button', { name: `${b.gelesen}: Cüz ${zweiter}`, exact: true }).click();
  await expect(ansage(ich)).toHaveText(satz(b.gemeldet, zweiter));
  await expect(ich.getByText(`${zahl + 1}/30`)).toBeVisible();
  await page.waitForTimeout(700);
  await ich.getByRole('button', { name: b.rueckgaengig }).click();
  await expect(ich.getByText(`${zahl}/30`)).toBeVisible();
  await page.reload();
  await expect(ich.getByRole('button', { name: satz(b.uebernommen, zweiter), exact: true })).toBeVisible();
  await leeren(ich);
  await expect.poll(() => oeffentlichFrei(page, titel)).toBe(vorher);

  // Ohne Skript: dasselbe Formular, derselbe Satz
  const ohneSkript = await browser.newContext({ javaScriptEnabled: false, storageState: await page.context().storageState() });
  const leise = kasten(await ohneSkript.newPage(), titel);
  await leise.page().goto('/mein-bereich/hatim');
  await nimm(leise, erster).click();
  await expect(ansage(leise)).toHaveText(satz(b.uebernommen, erster));
  await leise.getByRole('button', { name: `${b.zurueckgeben}: Cüz ${erster}`, exact: true }).click();
  await expect(ansage(leise)).toHaveText(satz(b.zurueckgegeben, erster));
  await ohneSkript.close();
});

test('Kinderkonto: übernimmt nicht, erfährt warum und liest von hier aus alle dreißig', async ({ page }) => {
  test.setTimeout(120_000);
  if (await istVorfuehrung(page)) await testzugang(page, 'kind');
  else await kindAnmelden(page, beispielkonten().kind);
  expect((await page.goto('/mein-bereich/hatim'))?.status()).toBe(200);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1, name: h.titel, exact: true })).toBeVisible();
  await expect(main.getByText(h.kind.text)).toBeVisible();
  await expect(main.locator('a[href^="/quran/cuz/"]')).toHaveCount(30);
  await expect(main.locator('button[value^="nimm-"]')).toHaveCount(0);
  await expect(main.getByRole('link', { name: h.kind.weiter })).toHaveAttribute('href', '/hatim');
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
});
