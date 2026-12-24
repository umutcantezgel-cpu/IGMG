/** Bilder zum Band „Imam und Hoca“ (`docs/handbuch/imam.md`); Felder: `_lauf/redesign/WELLE-29.md`, Vertrag Nr. 5 */

/** Hält breite Seiten schmal und einspaltig, damit die Schrift im Bild auch am Telefon lesbar bleibt */
const schmal = (page, css) =>
  page.addStyleTag({
    content: `${css}{max-inline-size:44rem!important}
      .formabschnitt{grid-template:none!important}
      .formabschnitt>*{grid-area:auto!important;position:static!important}`,
  });
/** Blendet aus, was im Ausschnitt steht, aber nicht zum Schritt gehört */
const ohne = (page, css) => page.addStyleTag({ content: `${css}{display:none!important}` });

const bilder = {
  'imam-freigeben': {
    konto: 'imam',
    pfad: '/verwaltung/freigaben',
    breite: 1280,
    // Das Blatt ist lang; gezeigt werden sein Kopf, die ersten Angaben und die Entscheidung
    schritt: (page) => ohne(page, '.blattbalken, .pruefblatt > dl > div:nth-child(n+4), .pruefblatt > div:not(#entscheidung)'),
    ausschnitt: '.pruefblatt',
    marken: ['#pruefblatt', '#entscheidung [name=kommentar]', '#entscheidung button[aria-label^="Freigeben"]'],
  },
  'imam-uebersetzung-freigeben': {
    konto: 'imam',
    pfad: '/verwaltung/koran/ausgaben',
    breite: 1280,
    schritt: async (page) => {
      // Die Lizenzzeile nennt eine Nummer aus unseren Unterlagen, die niemandem hilft
      await page.evaluate(() => {
        for (const dd of document.querySelectorAll('main dd')) {
          if (/ \(Freigabe MN-\d+\)/.test(dd.textContent)) dd.textContent = dd.textContent.replace(/ \(Freigabe MN-\d+\)/, '');
        }
      });
      await ohne(page, 'main li dl > div:last-child');
      await page.locator('main form input[type=checkbox]').first().check();
    },
    ausschnitt: 'main li:has(form input[type=checkbox])',
    marken: ['main li dl', 'main li form input[type=checkbox]', 'main li form button[type=submit]'],
  },
  'imam-wortbedeutungen': {
    konto: 'imam',
    pfad: '/verwaltung/koran/woerter',
    breite: 1280,
    schritt: (page) => schmal(page, '[aria-labelledby=woerter-cuz30]'),
    ausschnitt: '[aria-labelledby=woerter-cuz30]',
    hoechstens: 560,
    marken: ['[aria-labelledby=woerter-cuz30] a'],
  },
  'imam-hadith-oeffnen': {
    konto: 'imam',
    pfad: '/verwaltung/koran/hadith',
    breite: 1280,
    schritt: (page) => page.locator('main [name=nummer]').fill('1'),
    ausschnitt: '[aria-labelledby=hadith-oeffnen]',
    marken: ['main [name=nummer]', '[aria-labelledby=hadith-oeffnen] [type=submit]'],
  },
  'imam-besondere-tage': {
    konto: 'imam',
    pfad: '/verwaltung/besondere-tage?jahr=2027',
    breite: 1280,
    schritt: async (page) => {
      await schmal(page, 'main');
      await ohne(page, 'section:has(#vorschlaege) ~ *, main div:has(h1):not(:has(#vorschlaege))');
    },
    ausschnitt: 'main',
    hoechstens: 1040,
    marken: ['main nav a[aria-current]', 'main form [type=submit]'],
  },
  'imam-wissensthema': {
    konto: 'imam',
    pfad: '/verwaltung/wissen/neu',
    breite: 1280,
    schritt: async (page) => {
      await schmal(page, 'main form');
      await page.locator('[name=slug]').fill('beispielthema');
      await page.locator('[name=titelDe]').fill('Beispielthema');
      await page.locator('[name=kurztextDe]').fill('Hier stehen ein bis zwei Sätze zum Thema.');
      await page.locator('[name=kurztextDe]').blur();
    },
    ausschnitt: 'main form',
    hoechstens: 640,
    marken: ['main form [name=slug]', 'main form [name=titelDe]', 'main form [name=kurztextDe]'],
  },
  'imam-rezitation-anlegen': {
    konto: 'imam',
    pfad: '/verwaltung/rezitationen/neu',
    breite: 1280,
    schritt: async (page) => {
      await page.locator('[name=nameDe]').fill('Beispielaufnahme');
      await page.locator('[name=rezitator]').fill('Name der Person');
      await page.locator('[name=lizenz]').fill('Mit Erlaubnis des Rezitators, nur für diese Website');
      await page.locator('[name=lizenz]').blur();
    },
    ausschnitt: 'main form:has([name=rezitator])',
    marken: ['main [name=nameDe]', 'main [name=rezitator]', 'main [name=lizenz]', 'main form:has([name=rezitator]) [type=submit]'],
  },
};
export default bilder;
