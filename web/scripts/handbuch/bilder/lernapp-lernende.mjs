/** Bilder zum Band „Lern-App: Sprachen lernen“ (`docs/handbuch/lernapp-lernende.md`); Felder: `_lauf/redesign/WELLE-29.md`, Vertrag Nr. 5 */

/** Ohne Anmeldung: Jedes Bild beginnt mit einem leeren Lernstand, nichts verlässt den Browser der Aufnahme */
const APP = { breite: 390 };
/** Diese Lektion beginnt gleich mit einer Frage */
const UEBEN = { ...APP, pfad: '/lern-app/de/tr-aus-de/ueben?l=tr-aus-de.a1.e02.l08' };
const antworte = async (page) => {
  await page.locator('[data-aufgabe] label').nth(1).click();
  await page.waitForTimeout(400);
};

const bilder = {
  'lernapp-anfangen': {
    ...APP,
    pfad: '/lern-app/de',
    ausschnitt: '.kurslade',
    marken: ['.kurslade', '.kurslade-griff'],
  },
  'lernapp-lektion': {
    ...UEBEN,
    schritt: antworte,
    ausschnitt: '.spieler',
    marken: ['[data-aufgabe] h2', '[data-aufgabe] label', '[data-aufgabe] [type=submit]'],
  },
  'lernapp-offline': {
    ...APP,
    pfad: '/lern-app/de/tr-aus-de',
    ausschnitt: 'section[aria-labelledby=einheit-1]',
    marken: ['#einheit-1', 'role=button[name="Einheit offline speichern"]'],
  },
  'lernapp-tagesziel': {
    ...APP,
    pfad: '/lern-app/de/einstellungen',
    ausschnitt: 'fieldset:has(#tagesziel-text)',
    marken: ['fieldset:has(#tagesziel-text) legend', 'fieldset:has(#tagesziel-text) label'],
  },
  'lernapp-melden': {
    ...UEBEN,
    async schritt(page) {
      await antworte(page);
      await page.locator('[data-aufgabe] [type=submit]').click();
      await page.waitForTimeout(800);
      // Mit der Taste, weil unten links im Entwicklungsserver ein Zeichen auf dem Knopf liegt
      await page.getByRole('button', { name: 'Fehler melden' }).press('Enter');
      await page.locator('dialog[open] form label').first().waitFor();
      await page.getByText('Meine Antwort hätte stimmen sollen').click();
    },
    ausschnitt: 'dialog[open]',
    hoechstens: 860,
    marken: ['dialog[open] form label', 'dialog[open] form [type=submit]'],
  },
};

export default bilder;
