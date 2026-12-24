import { expect, test, type Page } from '@playwright/test';
import bereich from '../../messages/bereiche/moschee-anfrage.json';

/**
 * Entwurf für andere Moscheen (Welle 26): Am Griff wird die gezeichnete Seite schmaler und ordnet sich neu, die drei Knöpfe und die
 * Pfeiltasten tun dasselbe. „Diesen Entwurf anfragen“ legt den Entwurf vor das Formular, und Blatt und Notizfeld bleiben gleich.
 */
const m = bereich.de.moscheeAnfrage.modell;
const schirm = (page: Page) => page.locator('.modell-schirm');
const breite = async (page: Page) => {
  const [innen, aussen] = [await schirm(page).boundingBox(), await page.locator('figure.modell').boundingBox()];
  return Math.round((innen!.width / aussen!.width) * 100);
};
const menueZu = (page: Page) => page.locator('.modell-menue');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('igmg-konzepthinweis-gesehen', '1'));
});

test('Rahmen: ziehen, Pfeiltasten und Knöpfe', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Der Griff steht erst ab dem Tablet');
  await page.goto('/webseite-fuer-moscheen');
  const regler = page.getByRole('slider', { name: m.ziehen });
  await expect(page.getByRole('radio', { name: m.geraete.rechner })).toBeChecked();
  expect(await breite(page)).toBe(91);
  await expect(menueZu(page)).toBeHidden();

  // An der Kante anfassen und nach innen ziehen: Der Rahmen folgt sofort, seine rechte Kante bleibt stehen
  const griff = (await page.locator('.modell-griff').boundingBox())!;
  const figur = (await page.locator('figure.modell').boundingBox())!;
  const vorher = (await schirm(page).boundingBox())!;
  const [x, y] = [griff.x + griff.width / 2, griff.y + griff.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + figur.width * 0.38, y, { steps: 6 });
  await expect(regler).toHaveAttribute('aria-valuetext', m.geraete.tablet);
  const mitten = (await schirm(page).boundingBox())!;
  expect(Math.abs(mitten.x - vorher.x - figur.width * 0.38)).toBeLessThan(3);
  expect(Math.abs(mitten.x + mitten.width - vorher.x - vorher.width)).toBeLessThan(1);
  await page.mouse.up();
  // Nah an einem Gerät rastet er ein
  await expect.poll(() => breite(page)).toBe(52);
  await expect(page.getByRole('radio', { name: m.geraete.tablet })).toBeChecked();
  await expect(menueZu(page)).toBeVisible();

  await regler.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => breite(page)).toBe(35);
  await expect(regler).toHaveAttribute('aria-valuetext', m.geraete.telefon);
  // Das Tor steht jetzt unter dem Gruß
  await expect
    .poll(async () => (await page.locator('.modell-tor').boundingBox())!.y - (await page.locator('.modell-gruss strong').boundingBox())!.y)
    .toBeGreaterThan(20);

  await page.locator('.modell-geraete label[data-geraet="rechner"]').click();
  await expect.poll(() => breite(page)).toBe(91);
  await expect(menueZu(page)).toBeHidden();

  // Der Rahmen darf überall stehen bleiben: In keiner Breite bricht ein Wort des Namens, nie liegt das Telefon auf der Unterschrift
  await page.getByLabel(m.name).fill('BEISPIEL MOSCHEE');
  const fehler = await page.locator('.modell-platz').evaluate((platz) => {
    const aus: string[] = [];
    const flaechen = (text: Node, von: number, bis: number) => {
      const r = document.createRange();
      r.setStart(text, von);
      r.setEnd(text, bis);
      return [...r.getClientRects()];
    };
    // Wie beim Ziehen: Die Schrift folgt sofort, ohne Übergang
    platz.dataset.faehrt = '';
    for (let b = 91; b >= 35; b--) {
      platz.style.setProperty('--modell-b', String(b));
      const name = platz.querySelector('.modell-gruss strong')!.firstChild as Text;
      for (const w of name.data.matchAll(/\S+/g))
        if (flaechen(name, w.index, w.index + w[0].length).length > 1) aus.push(`${b}: ${w[0]} bricht`);
      const telefon = platz.querySelector('.modell-telefon')!.getBoundingClientRect();
      const satz = platz.parentElement!.querySelector('figcaption output')!.firstChild as Text;
      if (flaechen(satz, 0, satz.length).some((z) => z.left < telefon.right && z.top < telefon.bottom))
        aus.push(`${b}: Unterschrift verdeckt`);
    }
    return aus;
  });
  expect(fehler).toEqual([]);
});

test('Der Entwurf geht mit in die Anfrage', async ({ page }, info) => {
  await page.goto('/webseite-fuer-moscheen');
  if (info.project.name === 'telefon') {
    await expect(page.getByRole('radio', { name: m.geraete.telefon })).toBeChecked();
    await page.locator('.modell-geraete label[data-geraet="tablet"]').click();
    await expect.poll(() => breite(page)).toBe(94);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await expect(page.getByText(m.ihrEntwurf, { exact: true })).toHaveCount(0);
  await page.getByLabel(m.name).fill('Beispiel Moschee');
  await page.getByRole('link', { name: m.anfragen }).click();

  const blatt = page.locator('#anfrage .entwurfsblatt');
  const notiz = page.locator('#anfrage [name="additionalInfo"]');
  await expect(blatt).toBeInViewport();
  await expect(blatt).toContainText('Beispiel Moschee');
  await expect(blatt).toContainText('Grün, Himmel zu Aufgang');
  await expect(page.locator('#anfrage [name="mosqueName"]')).toHaveValue('Beispiel Moschee');
  await expect(notiz).toHaveValue(/^Entwurf: Grün, Himmel zu Aufgang\. .*#entwurf=160\.gunes\.Beispiel%20Moschee$/);

  // Zurück, andere Farbe, wieder anfragen: Blatt und Notiz sagen dasselbe, eigene Worte bleiben stehen
  await notiz.evaluate((e: HTMLTextAreaElement) => (e.value = `Bitte abends anrufen.\n${e.value}`));
  await blatt.getByRole('link', { name: m.aendern }).click();
  await expect(page.getByLabel(m.name)).toBeInViewport();
  await page.getByLabel(m.farbe).fill('250');
  await page.getByRole('link', { name: m.anfragen }).click();
  await expect(blatt).toContainText('Blau, Himmel zu Aufgang');
  await expect(notiz).toHaveValue(/^Bitte abends anrufen\.\nEntwurf: Blau, Himmel zu Aufgang\. \S+$/);

  // Was die Person selbst ändert, gehört ihr: Der ergänzte Name bleibt ganz, die gelöschte Notiz kommt erst mit „anfragen“ zurück
  const name = page.locator('#anfrage [name="mosqueName"]');
  await name.fill('Beispiel Moschee Nord');
  await notiz.evaluate((e: HTMLTextAreaElement) => (e.value = 'Bitte abends anrufen.'));
  await page.locator('.modell-geraete label[data-geraet="telefon"]').click();
  await expect(page.getByRole('radio', { name: m.geraete.telefon })).toBeChecked();
  await expect(notiz).toHaveValue('Bitte abends anrufen.');
  await page.getByLabel(m.name).fill('Beispiel');
  await expect(blatt).toContainText('Beispiel');
  await expect(name).toHaveValue('Beispiel Moschee Nord');
  await page.getByRole('link', { name: m.anfragen }).click();
  await expect(name).toHaveValue('Beispiel');
  await expect(notiz).toHaveValue(/^Bitte abends anrufen\.\nEntwurf: Blau, Himmel zu Aufgang\. \S+entwurf=250\.gunes\.Beispiel$/);
  await expect(page.locator('main form')).toHaveCount(1);
});

test('Ein verschickter Entwurf liegt gleich vor dem Formular', async ({ page }) => {
  await page.goto('/webseite-fuer-moscheen#entwurf=30.aksam.Beispiel');
  const blatt = page.locator('#anfrage .entwurfsblatt');
  await expect(blatt).toContainText('Granatrot, Himmel zu Maghrib');
  await expect(page.locator('#anfrage [name="mosqueName"]')).toHaveValue('Beispiel');
});

test('Wer tippt und anfragt, bevor die Seite wach ist, behält seinen Namen', async ({ page }) => {
  let frei = () => {};
  const wach = new Promise<void>((r) => (frei = r));
  await page.route(/\.js(\?|$)/, async (r) => {
    await wach;
    await r.continue();
  });
  await page.goto('/webseite-fuer-moscheen', { waitUntil: 'commit' });
  await page.locator('.modellname').fill('Beispiel Moschee');
  await expect(page.locator('.modell-gruss strong')).toHaveText('Ihre Moschee');
  await page.getByRole('link', { name: m.anfragen }).click();
  frei();
  await expect(page.locator('.modell-gruss strong')).toHaveText('Beispiel Moschee');
  await expect(page.locator('#anfrage .entwurfsblatt')).toContainText('Beispiel Moschee');
  await expect(page.locator('#anfrage [name="mosqueName"]')).toHaveValue('Beispiel Moschee');
});
