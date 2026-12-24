import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * E2E Zustandswechsel (ADR 0055 „Flüssig“ Nr. 16 und 37–39): Was sich auf der Seite umordnet, rückt in einem Zug an seinen Platz.
 * Gemessen wird, was die Bewegung selbst über sich sagt (`id: 'gleitet'`), nicht die Zeit auf der Uhr des Testrechners.
 */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

/** Tippt und liest im selben Augenblick, was sich bewegt und wie lange; `imBild` steht beim Tipp mitten im Fenster */
const tippe = (page: Page, knopf: string, imBild: string) =>
  page.evaluate(
    ([wahl, ort]) => {
      const taste = document.querySelector<HTMLElement>(wahl!);
      // Bewegt wird nur, was im Bild ist: Zwischen den Knöpfen und der Liste liegt der Wochenteppich
      document.querySelector(ort!)?.scrollIntoView({ block: 'center', behavior: 'instant' });
      taste?.click();
      return document
        .getAnimations()
        .filter((a) => a.id === 'gleitet')
        .map((a) => ({
          ende: Number(a.effect?.getComputedTiming().endTime),
          werte: Object.keys((a.effect as KeyframeEffect).getKeyframes()[0]!),
        }));
    },
    [knopf, imBild],
  );

const FILTER = 'main button[aria-pressed="false"]';
const ZEILE = 'main li[data-kategorie]';

test('Filter: ein Zug, höchstens 350 ms, danach bleibt nichts übrig', async ({ page }) => {
  await page.goto('/veranstaltungen');
  // Der Teil mit den Wegen lädt nach der Seite; bis dahin wechselt die Liste ohne Weg
  await expect.poll(async () => (await tippe(page, FILTER, ZEILE)).length, { timeout: 15_000 }).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.id === 'gleitet').length)).toBe(0);
  const wege = await tippe(page, FILTER, ZEILE);
  for (const weg of wege) {
    expect(weg.ende).toBeLessThanOrEqual(350);
    expect(
      weg.werte.filter((w) => !['offset', 'computedOffset', 'easing', 'composite', 'translate', 'opacity', 'clipPath'].includes(w)),
    ).toEqual([]);
  }
  await expect(page.locator('main [aria-hidden="true"][inert][style*="fixed"]')).toHaveCount(0);
});

test('Mit reduzierter Bewegung wechselt die Liste ohne Weg', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/veranstaltungen');
  await page.waitForLoadState('networkidle');
  const gedrueckt = page.locator('main button[aria-pressed="true"]').first();
  const vorher = await gedrueckt.textContent();
  await expect
    .poll(async () => {
      expect(await tippe(page, FILTER, ZEILE)).toEqual([]);
      return gedrueckt.textContent();
    })
    .not.toBe(vorher);
});

test('Reiter: Der Nachbar rückt nicht, wenn das Wort fett wird', async ({ page }) => {
  await page.goto('/gebetszeiten');
  const reiter = page.locator('main').getByRole('tab');
  const breiten = () => reiter.evaluateAll((alle) => alle.map((e) => Math.round(e.getBoundingClientRect().width)));
  const vorher = await breiten();
  await expect(async () => {
    await reiter.nth(1).click();
    await expect(reiter.nth(1)).toHaveAttribute('aria-selected', 'true', { timeout: 500 });
  }).toPass();
  expect(await breiten()).toEqual(vorher);
});

/** Merkt sich von jedem Seitenwechsel, was der Kopf tut und welche Ebenen sich bewegen */
type Wechsel = { kopf: string | undefined; ueber: string; bewegt: string[] };
async function mitschnitt(page: Page) {
  await page.addInitScript(() => {
    const liste: unknown[] = [];
    Object.assign(window, { __wechsel: liste });
    const starte = document.startViewTransition.bind(document);
    document.startViewTransition = (rein) => {
      const u = starte(rein);
      void u.ready.then(() =>
        liste.push({
          kopf: document.documentElement.dataset.kopf,
          ueber: document.documentElement.style.getPropertyValue('--seite-ueber'),
          bewegt: document
            .getAnimations()
            .map((a) => `${(a.effect as KeyframeEffect).pseudoElement ?? ''} ${(a as CSSAnimation).animationName}`),
        }),
      );
      return u;
    };
  });
  return () => page.evaluate(() => (window as unknown as { __wechsel: Wechsel[] }).__wechsel);
}

/** Erst mit dem Skript fließt der Wechsel; ein Klick davor lädt die nächste Seite ganz gewöhnlich */
const hydriert = (ziel: Locator) =>
  expect.poll(() => ziel.evaluate((e) => Object.keys(e).some((k) => k.startsWith('__reactProps')))).toBe(true);

test('Seitenwechsel: Der Kopf reißt nie ab, weder aus der Mitte einer Seite noch in die Mitte einer Seite', async ({ page }) => {
  const wechsel = await mitschnitt(page);
  await page.goto('/ueber-uns');
  const weiter = page.locator('main a[href="/kontakt"]').last();
  await weiter.scrollIntoViewIfNeeded();
  await expect(page.locator('header').first()).not.toBeInViewport();
  await hydriert(weiter);
  await weiter.click();
  await expect(page).toHaveURL(/\/kontakt$/);
  // Die alte Seite steht bis zum oberen Rand, der neue Kopf schiebt sich darüber
  await expect.poll(async () => (await wechsel()).length).toBe(1);
  const [hin] = await wechsel();
  expect(hin).toMatchObject({ kopf: 'kommt', ueber: '0px' });
  expect(hin!.bewegt).toContain('::view-transition-new(kopf) kopf-kommt');

  // Von oben mitten in eine Seite: Der stehende Kopf geht hinaus
  await page.goto('/ueber-uns');
  await page.evaluate(() => {
    const a = document.querySelector<HTMLAnchorElement>('header a[href="/"]')!;
    a.href = '/kontakt#nachricht';
  });
  await page.locator('header a[href="/kontakt#nachricht"]').first().click();
  await expect(page).toHaveURL(/#nachricht$/);
  await expect.poll(async () => (await wechsel()).length).toBe(1);
  const [mitten] = await wechsel();
  expect(mitten!.kopf).toBe('geht');
  expect(mitten!.bewegt).toContain('::view-transition-group(kopf) kopf-geht');
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.kopf ?? 'fertig')).toBe('fertig');
});

test('Eintrittskarte: Das angetippte Feld im Teppich wird zum Abriss, dahinter schiebt sich das Papier hervor', async ({ page }) => {
  const wechsel = await mitschnitt(page);
  await page.goto('/veranstaltungen');
  // Am Telefon ist der Teppich ein Bild mit Feldern, sonst steht der Titel mit im Feld
  const feld = page.locator('main :is(.wochenbild-feld, .woche-block)').filter({ visible: true }).first();
  test.skip((await feld.count()) === 0, 'Keine Termine in den nächsten sieben Tagen');
  const slug = (await feld.getAttribute('href'))!.split('/').pop()!;
  await hydriert(feld);
  await feld.click();
  await expect(page).toHaveURL(new RegExp(`/${slug}$`));
  await expect.poll(async () => (await wechsel()).length).toBe(1);
  const [karte] = await wechsel();
  const namen = karte!.bewegt.join('\n');
  // Fläche und Uhrzeit fliegen getrennt, der Titel kommt mit dem Papier
  expect(namen).toContain(`::view-transition-group(v-${slug}-feld)`);
  expect(namen).toContain(`::view-transition-group(v-${slug}-zeit)`);
  expect(namen).toContain('::view-transition-new(karte-papier) karte-schiebt');
  expect(namen).toContain('::view-transition-new(karte-schrift) karte-schiebt');
  // Weder die alte Fläche noch die alte Zahl blendet durch: Vom ersten Bild an steht das Neue
  expect(namen).not.toMatch(/::view-transition-old\(v-/);
  // Danach ist die Karte gewöhnliche Seite: keine Namen, kein Kennzeichen
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.uebergang ?? 'fertig')).toBe('fertig');
  await expect(page.locator('.karte-haupt')).toHaveCSS('view-transition-name', 'none');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('Eintrittskarte: Mit reduzierter Bewegung steht die Seite ohne Weg da', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const wechsel = await mitschnitt(page);
  await page.goto('/veranstaltungen');
  const feld = page.locator('main :is(.wochenbild-feld, .woche-block)').filter({ visible: true }).first();
  test.skip((await feld.count()) === 0, 'Keine Termine in den nächsten sieben Tagen');
  await feld.click();
  await expect(page).toHaveURL(/\/veranstaltungen\/[^/]+$/);
  await expect(page.locator('.karte-abriss')).toBeVisible();
  expect(await wechsel()).toEqual([]);
});
