/** Bilder zum Band „Ehrenamt“ (`docs/handbuch/ehrenamt.md`); Felder: `_lauf/redesign/WELLE-29.md`, Vertrag Nr. 5 */

/** Von der Liste zum Eintrag. Kennungen sind in jedem Bau andere: Der Schritt trägt die Adresse selbst ein, „Zeig es mir“ braucht sie. */
async function hinein(bild, page) {
  const dienst = page.locator('a[href*="/verwaltung/ehrenamt/"]').filter({ hasText: 'Teedienst' }).first();
  const ziel = new URL(await dienst.getAttribute('href'), page.url());
  bild.pfad = ziel.pathname;
  await page.goto(ziel.href);
  await page.waitForTimeout(1000);
}
/** Kürzt ein langes Blatt auf die Teile, von denen die Schritte sprechen */
const ohne = (page, css) => page.addStyleTag({ content: `${css}{display:none!important}` });
const inTagen = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

const bilder = {
  'ehrenamt-ueberblick': {
    konto: 'redaktion',
    pfad: '/verwaltung/ehrenamt',
    breite: 390,
    // Platz für die Ziffer neben dem Satz
    schritt: (page) => page.addStyleTag({ content: 'main p{padding-left:1rem}' }),
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 660,
    marken: ['main p', 'main [data-eilt]', 'main li + li'],
  },
  'dienst-anlegen': {
    konto: 'redaktion',
    pfad: '/verwaltung/ehrenamt/neu',
    breite: 1280,
    schritt: async (page) => {
      await page.locator('[name=titelDe]').fill('Teedienst');
      await page.locator('[name=beschreibungDe]').fill('Tee kochen, ausschenken, Gläser spülen. Treffpunkt in der Küche.');
      await page.locator('[name=datum]').fill(inTagen(7));
      await page.locator('[name=von]').fill('12:30');
      await page.locator('[name=bis]').fill('14:30');
      await page.locator('[name=plaetze]').fill('4');
      await page.locator('[name=ohneKonto]').fill('1');
      await page.locator('[name=ohneKonto]').blur();
      // Die Überschriften der Teile kleben am Fenster; im Bild stehen sie an ihrem Anfang
      await page.addStyleTag({ content: 'main fieldset > *{position:static!important}' });
    },
    ausschnitt: 'main form',
    hoechstens: 770,
    marken: ['label:has([name=symbol][value=tee])', '[name=titelDe]', '[name=datum]'],
  },
  'dienst-jede-woche': {
    konto: 'redaktion',
    pfad: '/verwaltung/ehrenamt/neu',
    breite: 1280,
    schritt: async (page) => {
      await page.locator('[name=datum]').fill(inTagen(7));
      await page.locator('[name=von]').fill('12:30');
      await page.locator('[name=bis]').fill('14:30');
      await page.locator('[name=abstand][value=woche]').check({ force: true });
      await page.locator('[name=letzter]').fill(inTagen(63));
      await page.locator('[name=letzter]').blur();
    },
    ausschnitt: 'main form fieldset:has([name=abstand])',
    marken: ['label:has([name=abstand][value=woche])', '[name=letzter]'],
  },
  'dienst-aendern': {
    konto: 'redaktion',
    pfad: '/verwaltung/ehrenamt',
    breite: 1280,
    async schritt(page) {
      await hinein(this, page);
      await ohne(page, 'main form > fieldset:not(:has([name=umfang]))');
    },
    ausschnitt: 'main form',
    marken: ['label:has([name=umfang][value=einer])', 'role=button[name="Speichern"]'],
  },
  'dienst-faellt-aus': {
    konto: 'redaktion',
    pfad: '/verwaltung/ehrenamt',
    breite: 1280,
    async schritt(page) {
      await hinein(this, page);
    },
    ausschnitt: '[aria-labelledby=dienst-ausfall]',
    marken: ['role=button[name="Dieser Dienst fällt aus"]', 'role=button[name="Auch alle folgenden"]'],
  },
  'dienst-wer-kommt': {
    konto: 'redaktion',
    pfad: '/verwaltung/ehrenamt',
    breite: 390,
    async schritt(page) {
      await hinein(this, page);
    },
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 660,
    marken: ['[aria-labelledby=dienst-stand]', 'role=link[name="Namen anzeigen"]'],
  },
  'tafel-decken': {
    konto: 'redaktion',
    pfad: '/verwaltung/ehrenamt/tafel',
    breite: 1280,
    async schritt(page) {
      // Ein Termin ohne Tafel, darauf der Vorschlag „Frühstück“
      const termin = page.locator('main a[href*="/verwaltung/ehrenamt/tafel/"]').filter({ hasNotText: 'Tafel ansehen' }).first();
      const ziel = new URL(await termin.getAttribute('href'), page.url());
      this.pfad = ziel.pathname;
      await page.goto(ziel.href);
      await page.getByRole('button', { name: 'Frühstück' }).click();
      await page.waitForTimeout(1500);
    },
    ausschnitt: '.deck-tuch',
    hoechstens: 760,
    marken: ['role=button[name="Datteln: ein Teller mehr"]', '.deck-teller'],
  },
  'ehrenamt-liste': {
    konto: 'redaktion',
    pfad: '/verwaltung/ehrenamt',
    breite: 1280,
    schritt: (page) => page.emulateMedia({ media: 'print' }),
    ausschnitt: 'main',
    hoechstens: 640,
    marken: [],
  },
};
export default bilder;
