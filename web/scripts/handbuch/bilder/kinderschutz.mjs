/** Bilder zum Band „Kinderschutz“ (`docs/handbuch/kinderschutz.md`); Felder: `_lauf/redesign/WELLE-29.md`, Vertrag Nr. 5 */

/** Kürzt eine lange Seite auf die Teile, von denen die Schritte sprechen */
const ohne = (page, css) => page.addStyleTag({ content: `${css}{display:none!important}` });

const bilder = {
  'kinderschutz-lage': {
    konto: 'admin',
    pfad: '/verwaltung/kinderschutz',
    breite: 1280,
    schritt: (page) => ohne(page, 'main div:has(> [aria-labelledby=ks-lage]) > :first-child'),
    ausschnitt: 'main div:has(> [aria-labelledby=ks-lage])',
    rand: 26,
    marken: ['#ks-lage', '[aria-labelledby=ks-liste] tbody a'],
  },
  'meldung-bearbeiten': {
    konto: 'admin',
    pfad: '/verwaltung/kinderschutz',
    breite: 1280,
    // Kennungen sind in jedem Bau andere: Der Schritt geht von der Liste hinein und trägt die Adresse ein
    async schritt(page) {
      const ziel = new URL(await page.locator('[aria-labelledby=ks-liste] tbody a').first().getAttribute('href'), page.url());
      this.pfad = ziel.pathname;
      await page.goto(ziel.href);
      await page.waitForTimeout(1000);
      await page.locator('[aria-labelledby=ks-status] textarea').fill('Gespräch mit den Eltern vereinbart.');
      await page.locator('[aria-labelledby=ks-status] textarea').blur();
      await ohne(page, 'main div:has(> [aria-labelledby=ks-angaben]) > :not(section, div:last-child), [aria-labelledby=ks-kanal]');
    },
    ausschnitt: 'main div:has(> [aria-labelledby=ks-angaben])',
    rand: 20,
    marken: [
      '[aria-labelledby=ks-angaben]',
      'role=button[name="Kontext anzeigen"]',
      '[aria-labelledby=ks-status] select',
      '[aria-labelledby=ks-status] textarea',
      'role=button[name="Status speichern"]',
    ],
  },
  'notfall-pause': {
    konto: 'admin',
    pfad: '/verwaltung/kinderschutz',
    breite: 390,
    schritt: async (page) => {
      await page.locator('[aria-labelledby=ks-lage] textarea').fill('Vorfall in einer Gruppe wird geprüft.');
      await page.locator('[aria-labelledby=ks-lage] textarea').blur();
    },
    ausschnitt: '[aria-labelledby=ks-lage] > * + *',
    rand: 16,
    marken: ['[aria-labelledby=ks-lage] textarea', 'role=button[name="Notfall-Pause einschalten"]'],
  },
};
export default bilder;
