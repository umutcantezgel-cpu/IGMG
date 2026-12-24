/** Bilder zum Band „Lehrkräfte“ (`docs/handbuch/lehrkraefte.md`); Felder: `_lauf/redesign/WELLE-29.md`, Vertrag Nr. 5 */

const UNTERRICHT = { konto: 'lehrkraft', pfad: '/mein-bereich/unterricht', breite: 390 };

/** Kennungen sind in jedem Bau andere: Der Schritt geht über die Übersicht zur Gruppe und trägt die Adresse selbst ein. */
async function zurGruppe(bild, page, unter = '') {
  const ziel = await page
    .locator('main [aria-labelledby=gruppen-titel] a[href*="/unterricht/"]')
    .filter({ hasText: 'Elifbe' })
    .first()
    .getAttribute('href');
  await page.goto(new URL(ziel + unter, page.url()).href, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  bild.pfad = new URL(page.url()).pathname;
}
/** Blendet aus, was im Ausschnitt steht, aber nicht zum Schritt gehört; die feste Leiste am Telefon immer */
const ohne = (page, css = '') => page.addStyleTag({ content: `.meine-leiste${css && `,${css}`}{display:none!important}` });

const bilder = {
  'unterricht-anwesenheit': {
    ...UNTERRICHT,
    async schritt(page) {
      await page.locator('main a[href*="/anwesenheit/"]').first().click();
      await page.waitForURL(/\/anwesenheit\//);
      this.pfad = new URL(page.url()).pathname;
      await ohne(page);
      await page.locator('.anwesenheit-licht').filter({ hasText: 'Emre' }).click();
      await page.waitForTimeout(900);
    },
    ausschnitt: 'form:has(.anwesenheit), .anwesenheit',
    marken: ['.anwesenheit-licht', '.anwesenheit-wahl', '.anwesenheit-balken button:last-of-type'],
  },
  'unterricht-fortschritt': {
    ...UNTERRICHT,
    async schritt(page) {
      await zurGruppe(this, page, '/fortschritt');
      await ohne(page, '#hifz, main a[href="#hifz"]');
    },
    ausschnitt: 'main :has(> nav a[href*="kursart="])',
    hoechstens: 760,
    marken: ['main a[href*="kursart=elifbe"]', '#raster td button'],
  },
  'unterricht-hifz': {
    ...UNTERRICHT,
    async schritt(page) {
      await zurGruppe(this, page, '/fortschritt?kursart=hifz');
      await ohne(page);
    },
    ausschnitt: '.hifz',
    marken: ['.hifz-kind', '.hifz [name=vonVers]', '.hifz-schluss [type=submit]'],
  },
  'unterricht-aufgabe': {
    ...UNTERRICHT,
    async schritt(page) {
      await zurGruppe(this, page, '/lern-app?kurs=tr-aus-de');
      await page.getByText('Meine Familie').first().click();
      await page.waitForURL(/einheit=/);
      await page.waitForTimeout(1500);
      // Drei Lektionen genügen, damit das Blatt am Telefon lesbar bleibt
      await ohne(page, '.lektionsplatte:nth-child(n+4)');
    },
    ausschnitt: '#lektionen form',
    marken: ['#lektionen .lektionsplatte', '#lernapp-faellig', '#lektionen form [type=submit]'],
  },
  'unterricht-ausfallen': {
    ...UNTERRICHT,
    async schritt(page) {
      await zurGruppe(this, page);
      // Eine Woche genügt; das Kalenderblatt liegt sonst am unteren Rand des Telefons, weit weg vom Tag
      await ohne(
        page,
        '#termine ol:not(.wochenleiste) > li:not(:has([data-naechster])), .tageszettel::backdrop, .tageszettel :is(div:has(> ul), p:not(.zeit), a)',
      );
      await page.locator('#termine .tagfeld[data-naechster]').click();
      await page.waitForTimeout(700);
      await page.evaluate(() => {
        const blatt = document.querySelector('.tageszettel:popover-open');
        const feld = document.querySelector('#termine');
        const unten = feld.getBoundingClientRect().bottom + scrollY;
        feld.style.paddingBottom = `${blatt.offsetHeight + 36}px`;
        blatt.style.cssText = `position:absolute;inset:${unten + 12}px auto auto ${feld.getBoundingClientRect().left}px;margin:0;inline-size:${feld.offsetWidth}px`;
      });
    },
    ausschnitt: '#termine',
    hoechstens: 860,
    marken: ['#termine .tagfeld[data-naechster]', '#termine .tageszettel:popover-open form button'],
  },
  'unterricht-chat-eingreifen': {
    ...UNTERRICHT,
    async schritt(page) {
      await zurGruppe(this, page);
      await page.locator('main a[href*="/chat"]').first().click();
      await page.waitForURL(/\/chat/);
      this.pfad = new URL(page.url()).pathname;
      await page.waitForTimeout(1500);
      await ohne(page);
    },
    ausschnitt: '[aria-labelledby=chat-titel]',
    rand: 0,
    hoechstens: 640,
    marken: ['role=button[name="Entfernen"]', 'role=button[name="30 Min. stumm"]', 'role=button[name="Chat pausieren"]'],
  },
  'unterricht-moderation': {
    ...UNTERRICHT,
    async schritt(page) {
      await zurGruppe(this, page, '/moderation');
      await ohne(page);
    },
    ausschnitt: '#meldungen',
    marken: ['#meldungen a[aria-label^="Ansehen und bearbeiten"]'],
  },
};
export default bilder;
