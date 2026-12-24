/** Bilder zum Band „Unterricht“ (`docs/handbuch/bildung.md`); Felder: `_lauf/redesign/WELLE-29.md`, Vertrag Nr. 5 */

/** Von der Liste zum Eintrag. Kennungen sind in jedem Bau andere: Der Schritt trägt die Adresse selbst ein, „Zeig es mir“ braucht sie. */
async function hinein(bild, page, verweis, hash = '') {
  const ziel = new URL(await page.locator(verweis).first().getAttribute('href'), page.url());
  bild.pfad = ziel.pathname + ziel.search;
  await page.goto(ziel.href + hash);
  await page.waitForTimeout(1000);
}
/** Kürzt eine lange Seite auf die Teile, von denen die Schritte sprechen */
const ohne = (page, css) => page.addStyleTag({ content: `${css}{display:none!important}` });
/** Was am Fenster klebt (Überschriften, Bänder, der Balken unten), steht im Bild an seinem Platz im Blatt */
const ruhig = (page) =>
  page.evaluate(() => {
    for (const e of document.querySelectorAll('main *'))
      if (getComputedStyle(e).position === 'sticky') {
        e.style.setProperty('position', 'relative', 'important');
        e.style.setProperty('inset', 'auto', 'important');
      }
  });
/** Die Ziffer sitzt am linken Rand des Feldes: Der Text darin rückt ein Stück, damit er lesbar bleibt */
const platz = (page) =>
  page.addStyleTag({
    content: ':is(main, [role=dialog]) :is(input:not([type=checkbox], [type=radio]), select){padding-left:1.375rem!important}',
  });

const bilder = {
  'anmeldung-annehmen': {
    konto: 'bildung',
    pfad: '/verwaltung/eingaenge?art=voranmeldung',
    breite: 1280,
    async schritt(page) {
      await hinein(this, page, 'main table a[href*="/eingaenge/"]');
      await ohne(
        page,
        `main section:has(:is(#eingang-familie, #eingang-beitrag, #eingang-gesundheit, #eingang-einwilligungen, #eingang-notizen)),
        main section:has(a[href*="json"]), .kartei-fach:nth-of-type(3), .kartei-fach:nth-of-type(4),
        main :has(~ div > div > #aufnahme), #aufnahme p:not(fieldset p), #aufnahme fieldset > p`,
      );
      await ruhig(page);
    },
    ausschnitt: 'main',
    rand: 24,
    hoechstens: 1000,
    marken: [
      'main section:has(> #eingang-eltern)',
      '.kartei-fach',
      'main fieldset:has([name=eltern1])',
      '#aufnahme button[type=submit]',
      '.statusbalken button[name=status]',
    ],
  },
  papierformular: {
    konto: 'bildung',
    pfad: '/verwaltung/lernende/tabelle',
    breite: 1280,
    schritt: async (page) => {
      await page.getByRole('button', { name: 'Schüler/in hinzufügen' }).click();
      await page.locator('[role=dialog] [name=vorname]').fill('Mina');
      await page.locator('[role=dialog] [name=nachname]').fill('Beispiel');
      await page.locator('[role=dialog] [name=klasse]').selectOption({ index: 2 });
      await page.locator('[role=dialog] [name=nachname]').blur();
      await platz(page);
    },
    ausschnitt: '[role=dialog]',
    rand: 0,
    marken: [
      '[role=dialog] [name=vorname]',
      '[role=dialog] [name=klasse]',
      '[role=dialog] [name=geschlecht]',
      'role=button[name="Hinzufügen"]',
    ],
  },
  'kind-finden': {
    konto: 'bildung',
    pfad: '/verwaltung/lernende',
    breite: 390,
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 600,
    marken: ['main input', 'main .namenszeile'],
  },
  schuelertabelle: {
    konto: 'bildung',
    pfad: '/verwaltung/lernende/tabelle',
    breite: 1280,
    ausschnitt: 'main',
    rand: 24,
    hoechstens: 700,
    marken: [
      'main [role=tab]',
      '.klassenbuch-blick',
      'main .schuelerwerkzeug input[type=search]',
      '.klassenregister-marke',
      'role=button[name="Ganzer Schirm"]',
    ],
  },
  'google-tabelle': {
    konto: 'bildung',
    pfad: '/verwaltung/lernende/import',
    breite: 1280,
    schritt: platz,
    ausschnitt: 'main form:has([name=datei])',
    rand: 24,
    marken: ['[name=datei]', '[name=geschlecht]', '[name=klasseWennLeer]', 'role=button[name="Datei prüfen"]'],
  },
  'gruppe-anlegen': {
    konto: 'bildung',
    pfad: '/verwaltung/gruppen/neu',
    breite: 1280,
    schritt: async (page) => {
      await page.locator('[name=nameDe]').fill('Elifbe am Samstag');
      await page.locator('[name=kursart]').selectOption({ label: 'Elifbe' });
      await page.locator('[name=wochentage]').nth(5).check();
      await page.locator('[name=uhrzeitVon]').fill('10:00');
      await page.locator('[name=uhrzeitBis]').fill('11:30');
      await page.locator('[name=uhrzeitBis]').blur();
      await ruhig(page);
      await platz(page);
      await ohne(page, 'main .formabschnitt:has([name=chatModus]), main div:has(> [name=ort])');
    },
    ausschnitt: 'main form:has([name=nameDe])',
    rand: 24,
    hoechstens: 1040,
    marken: [
      '[name=nameDe]',
      '[name=kursart]',
      'main fieldset:has([name=wochentage]):not(:has([name=ort]))',
      '[name=beginn]',
      'role=button[name="Gruppe anlegen"]',
    ],
  },
  'kinder-in-gruppe': {
    konto: 'bildung',
    pfad: '/verwaltung/gruppen',
    breite: 390,
    async schritt(page) {
      await hinein(this, page, 'main a[href*="/verwaltung/gruppen/"]:not([href$="/neu"])');
      await ruhig(page);
    },
    ausschnitt: '#mitglieder div:has(> .wartereihe)',
    rand: 16,
    hoechstens: 560,
    marken: ['#mitglieder input[type=search]', '#mitglieder [data-wartet]'],
  },
  'kurs-aendern': {
    konto: 'bildung',
    pfad: '/verwaltung/kurse',
    breite: 1280,
    async schritt(page) {
      await hinein(this, page, 'main a[href*="/verwaltung/kurse/"]:not([href$="/neu"])');
      await ohne(
        page,
        `.schreibblatt > div > :has([name=beschreibungDe]), main form details,
        .formabschnitt:has(:is([name=hinweisDe], [name=sortierung], [name=titelTr])), main div:has(> :is([name=empfohlen], [name=leitungDe], [name=alterDe], [name=dauerDe], [name=ortDe], [name=kostenDe]))`,
      );
      await ruhig(page);
    },
    ausschnitt: 'main form.schreibtisch',
    rand: 24,
    hoechstens: 1200,
    marken: [
      'main .schreibblatt',
      '.formabschnitt:has([name=zielgruppeDe])',
      '.formabschnitt:has([name=verfuegbarkeit])',
      'main .standwahl',
      'role=button[name="Speichern"]',
    ],
  },
  'lehrplan-ordnen': {
    konto: 'bildung',
    pfad: '/verwaltung/lehrplan',
    breite: 1280,
    schritt: (page) => ohne(page, '.zugreihe:nth-child(n + 4), main [role=tablist]'),
    ausschnitt: 'main [role=tabpanel]:not([hidden])',
    rand: 24,
    hoechstens: 800,
    marken: ['.zugreihe [data-griff]', '.zugreihe summary', 'main form [name=titelDe]'],
  },
  'unterricht-planen': {
    konto: 'bildung',
    pfad: '/verwaltung/lehrplan/planer',
    breite: 1280,
    async schritt(page) {
      await hinein(this, page, 'main a[href*="gruppe="]');
      await ohne(
        page,
        `[data-planmonat] ~ [data-planmonat], .planer-wochen > * + *, .planer-wochen li[data-ablage]:nth-child(n + 3), .planer-vergangen, .planer-spalten > section:first-child > ol > li + li,
        .planer-spalten > section > p`,
      );
      await page.addStyleTag({ content: '[data-planmonat] label{padding-left:1.25rem}' });
      await ruhig(page);
    },
    ausschnitt: '[data-planer]',
    rand: 14,
    hoechstens: 1100,
    marken: [
      'role=button[name="Automatisch verteilen"]',
      '.schuljahresband',
      '.planer-spalten > section:first-child li',
      '[data-planmonat] li[data-ablage] label',
      'role=button[name="Änderungen speichern"]',
    ],
  },
  'urkunden-drucken': {
    konto: 'bildung',
    pfad: '/verwaltung/druckwerkstatt?vorlage=urkunde',
    breite: 1280,
    schritt: async (page) => {
      await page.getByLabel('Namen, einer je Zeile').fill('Mina Beispiel\nAli Beispiel');
      await page.getByLabel('Namen, einer je Zeile').blur();
      await ohne(
        page,
        `.dw-bank-gitter, main div:has(> div > .dw-bank) > :first-child, main div:has(+ .dw-bank) > fieldset ~ fieldset,
        main div:has(+ .dw-bank) div:has(> label + :is(input, textarea[lang=tr]))`,
      );
      // Das feine Muster der Urkunde ist schwer: etwas kleiner bleibt das Bild unter der Grenze
      await page.addStyleTag({ content: '.dw-stapel{scale:.85}' });
      await ruhig(page);
    },
    ausschnitt: 'main div:has(> div > .dw-bank)',
    rand: 14,
    hoechstens: 930,
    marken: ['role=button[name="Elifbe"]', 'main fieldset textarea', 'role=textbox[name="Wofür?"]', 'role=button[name="Drucken"]'],
  },
};
export default bilder;
