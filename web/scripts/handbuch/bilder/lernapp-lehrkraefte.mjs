/** Bilder zum Band „Lern-App in deiner Gruppe“ (`docs/handbuch/lernapp-lehrkraefte.md`); Felder: `_lauf/redesign/WELLE-29.md`, Vertrag Nr. 5 */

const GRUPPE = { konto: 'lehrkraft', pfad: '/mein-bereich/unterricht', breite: 390 };

/** Kennungen sind in jedem Bau andere: Der Schritt geht über die Übersicht zur Gruppe und trägt die Adresse selbst ein. */
async function zurLernApp(bild, page, dazu = '') {
  const ziel = await page
    .locator('main [aria-labelledby=gruppen-titel] a[href*="/unterricht/"]')
    .filter({ hasText: 'Elifbe' })
    .first()
    .getAttribute('href');
  await page.goto(new URL(`${ziel}/lern-app${dazu}`, page.url()).href, { waitUntil: 'load' });
  await page.addStyleTag({ content: '.meine-leiste{display:none!important}' });
  await page.waitForTimeout(1200);
  bild.pfad = new URL(page.url()).pathname;
}

const bilder = {
  'lernapp-regal': {
    ...GRUPPE,
    async schritt(page) {
      await zurLernApp(this, page, '?kurs=tr-aus-de');
    },
    ausschnitt: '.aufgabenplatz',
    hoechstens: 760,
    marken: ['.aufgabenbuch', '.einheitenplatte'],
  },
  'lernapp-stand': {
    ...GRUPPE,
    async schritt(page) {
      await zurLernApp(this, page);
      await page.locator('#stand summary').click();
      await page.waitForTimeout(500);
    },
    ausschnitt: '#stand',
    marken: ['#stand summary', '#stand tbody tr'],
  },
  'lernapp-gruppenziel': {
    ...GRUPPE,
    async schritt(page) {
      await zurLernApp(this, page);
      await page.locator('#gruppenziel summary').click();
      await page.locator('#lernapp-ziel').selectOption('200');
      await page.waitForTimeout(500);
    },
    ausschnitt: '#gruppenziel',
    marken: ['#gruppenziel summary', '#lernapp-ziel', '#gruppenziel [type=submit]'],
  },
};

export default bilder;
