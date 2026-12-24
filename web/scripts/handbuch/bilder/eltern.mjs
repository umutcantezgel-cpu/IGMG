/** Bilder zum Band „Eltern“ (`docs/handbuch/eltern.md`); Felder: `_lauf/redesign/WELLE-29.md`, Vertrag Nr. 5 */

/** Kennungen sind in jedem Bau andere: Der Schritt geht über die Liste zum Kind und trägt die Adresse selbst ein. */
async function zumKind(bild, page, name = 'Emre') {
  const ziel = await page.locator(`main a[aria-label^="Ansehen: ${name}"]`).first().getAttribute('href');
  await page.goto(new URL(ziel, page.url()).href, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  bild.pfad = new URL(page.url()).pathname;
}
/** Blendet aus, was im Ausschnitt steht, aber nicht zum Schritt gehört; die feste Leiste am Telefon immer */
const ohne = (page, css = '') => page.addStyleTag({ content: `.meine-leiste${css && `,${css}`}{display:none!important}` });

const KIND = { konto: 'eltern', pfad: '/mein-bereich/kinder', breite: 390 };

const bilder = {
  'eltern-stern-abmelden': {
    konto: 'eltern',
    pfad: '/mein-bereich',
    breite: 390,
    schritt: async (page) => {
      await ohne(page);
      await page.locator('.sternschalter').filter({ hasText: 'Emre' }).click();
      await page.waitForTimeout(700);
      await page.locator('input[name$="-grund"][value=krank]').check({ force: true });
      await page.waitForTimeout(300);
    },
    ausschnitt: '[aria-labelledby=ansteht-titel]',
    hoechstens: 640,
    marken: ['.sternschalter', 'main input[name$="-grund"]', '.absagestreifen button[type=submit]'],
  },
  'eltern-spaeter-abmelden': {
    ...KIND,
    async schritt(page) {
      await zumKind(this, page);
      await ohne(page);
      await page.locator('#kind-fehlt summary').click();
      await page.waitForTimeout(900);
    },
    ausschnitt: '#kind-fehlt',
    rand: 0,
    marken: ['#kind-fehlt summary', '#kind-fehlt [name=datum]', '#kind-fehlt [name=grund]', '#kind-fehlt [type=submit]'],
  },
  'eltern-karte-des-kindes': {
    ...KIND,
    schritt: (page) => ohne(page),
    ausschnitt: '.kinderblatt',
    marken: ['.kinderblatt-stand .teppichstreifen', '.kinderblatt-stand a[href*="/kinder/"]'],
  },
  'eltern-heft': {
    ...KIND,
    async schritt(page) {
      await zumKind(this, page);
      await ohne(page);
    },
    ausschnitt: '#heft',
    hoechstens: 620,
    marken: [],
  },
  'eltern-elternkanal': {
    ...KIND,
    async schritt(page) {
      const ziel = await page.locator('main a[href*="kanal=eltern"]').first().getAttribute('href');
      await page.goto(new URL(ziel, page.url()).href, { waitUntil: 'load' });
      await page.waitForTimeout(1200);
      this.pfad = new URL(page.url()).pathname;
      // Beim ersten Mal stehen die Regeln davor. Bestätigt wird hier nichts (das würde speichern): Das Bild zeigt das Feld, wie es danach aussieht.
      await ohne(page, 'div:has(> ul > [data-regel])');
      await page.evaluate(() => {
        for (const e of document.querySelectorAll('[aria-labelledby=chat-titel] form :disabled')) e.disabled = false;
        document.querySelector('[aria-labelledby=chat-titel] textarea').placeholder = 'Nachricht schreiben';
      });
    },
    ausschnitt: '[aria-labelledby=chat-titel]',
    rand: 0,
    marken: ['[aria-labelledby=chat-titel] textarea', '[aria-labelledby=chat-titel] form [type=submit]'],
  },
  'eltern-einwilligung': {
    ...KIND,
    async schritt(page) {
      await zumKind(this, page);
      await ohne(page);
      await page.locator('#einwilligung-push_kind summary, #einwilligung-push_kind button').first().click();
      await page.waitForTimeout(900);
    },
    ausschnitt: '#einwilligung-push_kind',
    rand: 6,
    marken: ['#einwilligung-push_kind summary', '#einwilligung-push_kind [name=einvernehmen]', '#einwilligung-push_kind [type=submit]'],
  },
  'eltern-passwort-kind': {
    ...KIND,
    async schritt(page) {
      await zumKind(this, page);
      // Die Zugangskarte darüber nennt die Adresse des Rechners, auf dem aufgenommen wird
      await ohne(page, '#zugangskarte');
      await page.locator('#zugang summary').first().click();
      await page.waitForTimeout(900);
    },
    ausschnitt: '#zugang .klappblatt',
    marken: ['#zugang summary', '#kind-passwort-neu', '#zugang form [type=submit]'],
  },
  'eltern-benachrichtigungen': {
    konto: 'eltern',
    pfad: '/mein-bereich/benachrichtigungen',
    breite: 390,
    schritt: (page) => ohne(page),
    ausschnitt: '#hinweis-im-browser',
    marken: ['#hinweis-im-browser [role=switch]'],
  },
  'eltern-mithelfen': {
    konto: 'eltern',
    pfad: '/mein-bereich/ehrenamt',
    breite: 390,
    schritt: (page) => ohne(page, '.dienst-stueck:first-child'),
    ausschnitt: 'main ul:has(> .dienst-stueck)',
    hoechstens: 640,
    marken: ['.dienst-stueck h3', '.dienst-stueck button[name=will][value=zu]:not([aria-hidden])'],
  },
  'eltern-hatim': {
    konto: 'eltern',
    pfad: '/mein-bereich/hatim',
    breite: 390,
    schritt: (page) => ohne(page),
    ausschnitt: 'main section[aria-labelledby^=hatim-]',
    hoechstens: 720,
    marken: ['.cuz-betten button'],
  },
  'eltern-zweiter-faktor': {
    konto: 'eltern',
    pfad: '/mein-bereich/konto',
    breite: 390,
    schritt: async (page) => {
      await ohne(page);
      await page.locator('main summary').filter({ hasText: 'Zwei-Faktor-Anmeldung' }).click();
      await page.waitForTimeout(900);
    },
    ausschnitt: '.bundstueck:has(#zwei-faktor)',
    marken: ['.bundstueck:has(#zwei-faktor) summary', '#zwei-faktor input[type=password]', '#zwei-faktor [type=submit]'],
  },
};
export default bilder;
