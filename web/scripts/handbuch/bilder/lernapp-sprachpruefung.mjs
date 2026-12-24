/**
 * Bilder zum Band „Die Sprachen der Lern-App prüfen“ (`docs/handbuch/lernapp-sprachpruefung.md`); Felder: `_lauf/redesign/WELLE-29.md`,
 * Vertrag Nr. 5.
 */
const bilder = {
  'sprachpruefung-beurteilen': {
    konto: 'admin',
    pfad: '/verwaltung/lernapp/sprachpruefung',
    breite: 1024,
    async schritt(page) {
      await page
        .getByRole('link', { name: /Stichprobe öffnen/ })
        .first()
        .click();
      await page.locator('.schreibblatt').waitFor();
      await page.waitForTimeout(800);
      await page.addStyleTag({ content: 'main aside{display:none!important}main .schreibblatt{grid-column:1/-1!important}' });
    },
    ausschnitt: 'main :has(> section > .schreibblatt), main :has(> .schreibblatt)',
  },
  'sprachpruefung-pruefende': {
    konto: 'admin',
    pfad: '/verwaltung/lernapp/pruefende',
    breite: 1280,
    async schritt(page) {
      await page.addStyleTag({
        content: 'main :has(> form [name=sprache_tr]){max-inline-size:44rem!important}',
      });
      await page.locator('main [name=sprache_tr]').first().selectOption('muttersprache');
    },
    ausschnitt: 'main :has(> form [name=sprache_tr])',
    marken: ['main [name=sprache_tr]', 'main form:has([name=sprache_tr]) [type=submit]'],
  },
};

export default bilder;
