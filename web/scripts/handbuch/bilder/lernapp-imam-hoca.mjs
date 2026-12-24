/**
 * Bilder zum Band „Die Lern-App prüfen“ (`docs/handbuch/lernapp-imam-hoca.md`); Felder: `_lauf/redesign/WELLE-29.md`, Vertrag Nr. 5.
 * Gezeigt wird nur die Bedienung: keine Aussage, keine Fundstelle.
 */
const LISTE = { konto: 'imam', pfad: '/verwaltung/lernapp/religioes', breite: 1280 };
const stil = (page, content) => page.addStyleTag({ content });

const bilder = {
  'lernapp-religioes-liste': {
    ...LISTE,
    // Die nächsten Zeilen sind Aussagen; schmal bleibt die Schrift auch am Telefon lesbar
    schritt: (page) => stil(page, 'main tbody tr:nth-child(n+2){display:none!important} main table{inline-size:44rem!important}'),
    ausschnitt: 'main table',
    marken: ['main tbody th', 'main tbody a[href*="/religioes/"]'],
  },
  'lernapp-religioes-urteil': {
    ...LISTE,
    async schritt(page) {
      const ziel = await page.locator('main a[href*="/religioes/aussage"]').first().getAttribute('href');
      await page.goto(new URL(ziel, page.url()).href, { waitUntil: 'load' });
      this.pfad = new URL(page.url()).pathname;
      // Nichts ist angekreuzt: Das Bild soll kein Urteil nahelegen
      await stil(
        page,
        'main form:has([name=urteil]){max-inline-size:44rem!important} main form textarea{min-block-size:0!important;block-size:4rem!important}',
      );
    },
    ausschnitt: 'main form:has([name=urteil])',
    hoechstens: 1100,
    marken: ['main [name=beleg]', 'main [name=urteil]', 'main form:has([name=urteil]) [type=submit]'],
  },
};

export default bilder;
