/** Bilder zum Band „Redaktion“ (`docs/handbuch/redaktion.md`); Felder: `_lauf/redesign/WELLE-29.md`, Vertrag Nr. 5 */
import { readFileSync } from 'node:fs';

/**
 * Lange Formulare: Der Anfang des Formulars und die Speicherleiste rücken zusammen, so wie auf einem Bildschirm dieser Höhe.
 * Die Leiste klebt am unteren Rand; ohne den Schnitt läge sie mitten auf den Feldern.
 */
const kurz = (page, hoehe, was = 'main form:has(.speicherbalken)') =>
  page.addStyleTag({
    content: `${was}{height:${hoehe}px!important;max-height:${hoehe}px!important;overflow:hidden!important;padding-inline:10px;margin-inline:-10px}`,
  });

/** Von der Liste zum Eintrag. Kennungen sind in jedem Bau andere: Der Schritt trägt die Adresse selbst ein, „Zeig es mir“ braucht sie. */
async function hinein(bild, page, ziel) {
  await ziel.first().click();
  await page.waitForURL((u) => /[0-9a-f-]{36}/.test(u.pathname));
  await page.waitForTimeout(900);
  bild.pfad = new URL(page.url()).pathname;
}
const inTagen = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const AUF_DER_WEBSITE = '[name=status][aria-label="Auf der Website"]';

const bilder = {
  'passwort-aendern': {
    konto: 'redaktion',
    pfad: '/verwaltung/konto',
    breite: 1280,
    ausschnitt: 'section[aria-labelledby=konto-passwort]',
    marken: ['[name=aktuell]', '[name=neu]', 'role=button[name="Passwort ändern"]'],
  },
  'uebersicht-der-verwaltung': {
    konto: 'redaktion',
    pfad: '/verwaltung',
    breite: 1280,
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 690,
    marken: ['.pult-post a', 'nav[aria-label=Schnellzugriff] a'],
  },
  springen: {
    konto: 'admin',
    pfad: '/verwaltung',
    breite: 1280,
    schritt: async (page) => {
      await page.keyboard.press('Control+k');
      await page.waitForTimeout(500);
      await page.keyboard.type('flyer');
      await page.waitForTimeout(400);
    },
    ausschnitt: 'body',
    rand: 0,
    hoechstens: 400,
    marken: ['dialog[open] svg', 'dialog[open] a[href]'],
  },
  'neuigkeit-schreiben': {
    konto: 'redaktion',
    pfad: '/verwaltung/neuigkeiten/neu',
    breite: 1280,
    hoehe: 1500,
    schritt: async (page) => {
      await page.locator('[name=titelDe]').fill('\u2002Neue Leseständer');
      await page.locator('[name=kurztextDe]').fill('Seit Samstag stehen sie im Gebetsraum. Danke an alle, die mitgetragen haben.');
      await page.locator(AUF_DER_WEBSITE).check({ force: true });
      await kurz(page, 1010);
    },
    ausschnitt: 'main form',
    hoechstens: 1030,
    marken: ['[name=titelDe]', '[name=kurztextDe]', 'role=button[name="Bild wählen"]', '[id$="-inhaltDe"] [role=group]', AUF_DER_WEBSITE],
  },
  'veranstaltung-anlegen': {
    konto: 'redaktion',
    pfad: '/verwaltung/veranstaltungen/neu',
    breite: 1280,
    hoehe: 1500,
    schritt: async (page) => {
      await page.locator('[name=titelDe]').fill('\u2002Frühstück für alle');
      await page.locator('[name=kurztextDe]').fill('Wir frühstücken zusammen. Bring mit, was du gern isst.');
      await page.locator('[name=datum]').fill(inTagen(16));
      await page.locator('[name=beginnZeit]').fill('10:00');
      await page.locator('[name=endeZeit]').fill('12:30');
      await page.locator('[name=ortDe]').fill('Gemeindesaal');
      await page.locator(AUF_DER_WEBSITE).check({ force: true });
      // Bild, Zielgruppe und langer Text gehören nicht zu diesen Schritten
      await page.addStyleTag({
        content:
          'main .schreibblatt [role=group],main .schreibblatt div:has(>[name=kategorie]),main .schreibblatt div:has(>[name=zielgruppeDe]),main .schreibblatt div:has(>[name=beschreibungDe]),main .formabschnitt div:has(>[name=whArt]),main .formabschnitt div:has(>h3){display:none!important} main .schreibblatt{padding-bottom:0!important}',
      });
      await kurz(page, 1085);
    },
    ausschnitt: 'main form',
    hoechstens: 1105,
    marken: ['[name=titelDe]', '[name=datum]', '[name=beginnZeit]', '[name=ortDe]', AUF_DER_WEBSITE],
  },
  'termin-aus-satz': {
    konto: 'redaktion',
    pfad: '/verwaltung/veranstaltungen/neu',
    breite: 1280,
    schritt: (page) => page.locator('input.wz-satz').fill('Sa 14–16 Uhr'),
    ausschnitt: 'main section.wz-tafel',
    rand: 0,
    marken: ['.wz-satz', '.takvim-seite', '[data-uebernehmen]'],
  },
  'termin-aus-nachricht': {
    konto: 'redaktion',
    pfad: '/verwaltung/veranstaltungen/neu',
    breite: 390,
    hoehe: 1500,
    schritt: async (page) => {
      await page.getByRole('button', { name: 'Nachricht einfügen' }).click();
      await page
        .locator('[id$="-zettel"]')
        .fill('Kermes im Hof\nSamstag, 9. Januar 2027 von 12 bis 17 Uhr\nOrt: Hof der Moschee\nBitte Kuchen mitbringen!');
      await page.waitForTimeout(600);
    },
    ausschnitt: 'main section.wz-tafel .wz-schreiben',
    rand: 18,
    hoechstens: 940,
    marken: ['[id$="-zettel"]', 'main section.wz-tafel dt', '[data-uebernehmen]'],
  },
  'termin-noch-einmal': {
    konto: 'redaktion',
    pfad: '/verwaltung/veranstaltungen',
    breite: 1280,
    async schritt(page) {
      await hinein(this, page, page.getByRole('link', { name: 'Bearbeiten: Jugendgruppe Treffen' }));
    },
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 330,
    marken: ['main a[href*="neu?von="] svg'],
  },
  'ankuendigung-schreiben': {
    konto: 'redaktion',
    pfad: '/verwaltung/ankuendigungen/neu',
    breite: 1280,
    hoehe: 1900,
    schritt: async (page) => {
      await page.locator('[name=titelDe]').fill('\u2002Heute ohne Heizung');
      await page.locator('[name=inhaltDe]').fill('Die Heizung im Gebetsraum ist aus. Bitte zieht euch warm an. Morgen läuft sie wieder.');
      await page.getByRole('button', { name: '3 Tage', exact: true }).click();
      await page.locator(AUF_DER_WEBSITE).check({ force: true });
      await page.addStyleTag({ content: 'main .schreibblatt div:has(>[name=link]){display:none!important}' });
      await kurz(page, 1250);
    },
    ausschnitt: 'main form',
    hoechstens: 1270,
    marken: ['[name=titelDe]', '[name=inhaltDe]', '[name=prioritaet]', 'role=button[name="3 Tage"]', AUF_DER_WEBSITE],
  },
  'startseite-ordnen': {
    konto: 'admin',
    pfad: '/verwaltung/startseite',
    breite: 1280,
    hoehe: 1500,
    schritt: (page) => page.addStyleTag({ content: 'main li[data-wandert]:nth-of-type(n+5){display:none!important}' }),
    ausschnitt: 'main form',
    marken: [
      '[data-ablage=moschee] input[type=checkbox]',
      'role=button[name="Nach unten: Unsere neue Moschee"]',
      'role=button[name="Reihenfolge speichern"]',
    ],
  },
  'kontaktdaten-aendern': {
    konto: 'admin',
    pfad: '/verwaltung/seiteninhalte/kontakt',
    breite: 1280,
    hoehe: 1500,
    schritt: (page) => kurz(page, 840),
    ausschnitt: 'main form',
    marken: ['nav[aria-label="Abschnitte dieser Seite"] a', '#feld-adresse', 'role=button[name="Speichern"]'],
  },
  'freitagspredigt-eintragen': {
    konto: 'admin',
    pfad: '/verwaltung/seiteninhalte/dachverband',
    breite: 1280,
    hoehe: 2600,
    schritt: (page) =>
      page.addStyleTag({
        content: 'main form li{display:none!important} main form:has(.speicherbalken){height:430px;max-height:430px;overflow:hidden}',
      }),
    ausschnitt: 'main > div:has(> form)',
    hoechstens: 960,
    marken: [
      'role=button[name="Jetzt aus dem Feed holen"]',
      'role=button[name="Freitagspredigt eintragen"]',
      'role=button[name="Speichern"]',
    ],
  },
  'seite-anlegen': {
    konto: 'admin',
    pfad: '/verwaltung/seiten/neu',
    breite: 1280,
    hoehe: 2900,
    schritt: async (page) => {
      await page.locator('[id$="-titelDe"]').fill('\u2002Unsere Bücherei');
      await page
        .locator('[id$="-beschreibungDe"]')
        .fill('Bücher für Kinder und Erwachsene, auf Deutsch und Türkisch. Ausleihen kostet nichts.');
      await page.locator('[name=statusWahl][id$="-status-veroeffentlicht"]').check({ force: true });
      await page.addStyleTag({
        content:
          'main [id$="-kopf"] div:has(>[id$="-organisation"]),main [id$="-kopf"] details,main section[aria-labelledby=abschnitt-3],main section[aria-labelledby=abschnitt-4]{display:none!important} main form .tiptap{min-height:5rem!important}',
      });
    },
    ausschnitt: 'main form',
    hoechstens: 1360,
    marken: [
      '[id$="-titelDe"]',
      'main [id*="-block-"]',
      'role=button[name="Baustein hinzufügen"]',
      '[name=statusWahl][id$="-status-veroeffentlicht"]',
    ],
  },
  'bausteine-auswahl': {
    konto: 'admin',
    pfad: '/verwaltung/seiten/neu',
    breite: 1280,
    hoehe: 3200,
    schritt: async (page) => {
      await page.getByRole('button', { name: 'Baustein hinzufügen' }).click();
      await page.waitForTimeout(500);
      await page.addStyleTag({ content: '.speicherbalken{display:none!important}' });
    },
    ausschnitt: '[id$="-auswahl"]',
    rand: 0,
    hoechstens: 1060,
    marken: [],
  },
  'menuepunkt-hinzufuegen': {
    konto: 'admin',
    pfad: '/verwaltung/menues',
    breite: 1280,
    hoehe: 2600,
    schritt: async (page) => {
      await page.getByRole('button', { name: 'Bearbeiten: Eintrag 2: Vorstand' }).click();
      await page.waitForTimeout(400);
      await page.addStyleTag({ content: 'main form ol li[data-wandert]:nth-of-type(n+3){display:none!important}' });
    },
    ausschnitt: 'main form',
    hoechstens: 1250,
    marken: [
      '[aria-label="Gruppen des Hauptmenüs"] button',
      'role=button[name="Eintrag hinzufügen"]',
      '[id$="-kinder-1-titel-de"]',
      'role=button[name="Menü speichern"]',
    ],
  },
  'foto-hochladen': {
    konto: 'redaktion',
    pfad: '/verwaltung/medien',
    breite: 390,
    schritt: async (page) => {
      const datei = new URL('../../../public/bilder/raum/mihrab.jpg', import.meta.url);
      await page.locator('[name=datei]').setInputFiles({ name: 'gebetsraum.jpg', mimeType: 'image/jpeg', buffer: readFileSync(datei) });
      await page.waitForTimeout(900);
      await page.locator('[name=altDe]').fill('Gebetsnische mit bunten Fliesen');
      await page.locator('[name=bildrechte]').fill('Foto: [Name], mit Erlaubnis');
    },
    ausschnitt: 'main form',
    rand: 0,
    hoechstens: 1300,
    marken: ['#medium-datei', '[name=altDe]', '[name=bildrechte]', '[name=personen]', 'role=button[name="Hochladen"]'],
  },
  'weiterleitung-anlegen': {
    konto: 'admin',
    pfad: '/verwaltung/weiterleitungen',
    breite: 1280,
    schritt: async (page) => {
      await page.locator('[name=von]').fill('/kermes-2025');
      await page.locator('[name=nach]').fill('/veranstaltungen');
    },
    ausschnitt: 'main form',
    marken: ['[name=von]', '[name=nach]', 'role=button[name="Weiterleitung speichern"]'],
  },
  'gebetszeiten-uebernehmen': {
    konto: 'admin',
    pfad: '/verwaltung/gebetszeiten',
    breite: 1280,
    hoehe: 3200,
    schritt: async (page) => {
      await page.locator('[name=aktiveQuelle]').first().check({ force: true });
      await page.waitForTimeout(500);
      await page.addStyleTag({
        // Der tägliche Abgleich daneben und die Anleitung stehen auf der Seite, das Bild zeigt nur den Weg der Tabelle
        content:
          'section[aria-labelledby=gz-quelle] .reiterfeld>.grid{display:block!important} section[aria-labelledby=gz-quelle] .reiterfeld>.grid>:not([aria-labelledby=gz-einfuegen]),section[aria-labelledby=gz-einfuegen] p,section[aria-labelledby=gz-einfuegen] ol{display:none!important}',
      });
    },
    ausschnitt: 'section[aria-labelledby=gz-quelle]',
    hoechstens: 1000,
    marken: [
      '[name=aktiveQuelle]',
      'role=link[name="IGMG-Gebetskalender für Wetzlar öffnen: externe Seite der IGMG"]',
      '[name=tabelle]',
      'role=button[name="Tabelle prüfen"]',
    ],
  },
  'besondere-tage-uebernehmen': {
    konto: 'admin',
    pfad: '/verwaltung/besondere-tage?jahr=2027',
    breite: 1280,
    hoehe: 1500,
    schritt: (page) => page.addStyleTag({ content: 'section[aria-labelledby=vorschlaege] li:nth-of-type(n+7){display:none!important}' }),
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 810,
    marken: [
      'nav[aria-label="Jahr wählen"] a',
      'section[aria-labelledby=vorschlaege] form button',
      'role=link[name="Eigenen Tag anlegen"]',
    ],
  },
  'vers-des-tages': {
    konto: 'imam',
    pfad: '/verwaltung/koran/des-tages',
    breite: 1280,
    ausschnitt: 'main div:has(> section[aria-labelledby=liste-vers-des-tages])',
    marken: ['[name=stelle]', 'role=link[name="Zu den Hadith-Listen"]'],
  },
  'rezitation-anlegen': {
    konto: 'imam',
    pfad: '/verwaltung/rezitationen/neu',
    breite: 1280,
    hoehe: 1400,
    schritt: async (page) => {
      await page.locator('[name=nameDe]').fill('Eigene Rezitation 2027');
      await page.locator('[name=rezitator]').fill('[Name des Rezitators]');
      await page.locator('[name=lizenz]').fill('Mit Erlaubnis des Rezitators, nur für diese Website');
    },
    ausschnitt: 'main form',
    marken: ['[name=nameDe]', '[name=rezitator]', '[name=art]', '[name=lizenz]'],
  },
  'hatim-anlegen': {
    konto: 'admin',
    pfad: '/verwaltung/hatim/neu',
    breite: 1280,
    hoehe: 1400,
    schritt: async (page) => {
      await page.locator('[name=titelDe]').fill('Hatim zum Ramadan 2027');
      await page.locator('[name=beginn]').fill('2027-02-08');
      await page.locator('[name=ziel]').fill('2027-03-08');
    },
    ausschnitt: 'main form',
    marken: ['[name=titelDe]', '[name=anlassDe]', '[name=beginn]', 'role=button[name="Hatim anlegen"]'],
  },
  'wissensthema-anlegen': {
    konto: 'imam',
    pfad: '/verwaltung/wissen/neu',
    breite: 1280,
    hoehe: 2200,
    schritt: async (page) => {
      await page.locator('[name=slug]').fill('testthema');
      await page.locator('[name=titelDe]').fill('[Titel des Themas]');
      await page.addStyleTag({
        content:
          'main form details,main form fieldset:has([name=sichtbar]){display:none!important} main form .tiptap{min-height:6rem!important}',
      });
    },
    ausschnitt: 'main form',
    hoechstens: 1100,
    marken: ['[name=slug]', '[name=titelDe]', 'role=button[name="Speichern und zur Prüfung geben"]'],
  },
  'freigeben-oder-zurueckweisen': {
    konto: 'imam',
    pfad: '/verwaltung/freigaben',
    breite: 1280,
    hoehe: 1500,
    // Die Texte selbst gehören nicht ins Handbuch: Hier steht nur der Kopf des Blattes und die Entscheidung
    schritt: (page) =>
      page.addStyleTag({
        content:
          'nav[aria-label="Stapel zur Prüfung"] li:nth-of-type(n+4),nav[aria-label="Stapel zur Prüfung"] ul>li>ul>li:nth-of-type(n+3),nav[aria-label="Stapel zur Prüfung"] [role=status],.pruefblatt>:not(header,#entscheidung),.blattbalken{display:none!important}',
      }),
    ausschnitt: 'main div:has(> nav[aria-label="Stapel zur Prüfung"])',
    marken: ['nav[aria-label="Stapel zur Prüfung"] li a', '#pruefblatt', '[name=kommentar]', 'button[aria-label^="Freigeben"]'],
  },
  'aushang-drucken': {
    konto: 'redaktion',
    pfad: '/verwaltung/aushang',
    breite: 1280,
    hoehe: 1300,
    schritt: (page) =>
      page.addStyleTag({
        content:
          'main p.max-w-einleitung,main fieldset:has([name$="-sprache"]),main div:has(>input[name$="-sprache"]),main :has(>[name$="-sprache"]){display:none!important} main .flex.flex-col.gap-8.print\\:hidden button{display:none!important}',
      }),
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 1330,
    marken: ['#aushang-termin', 'role=radio[name="Aushang A4"]', '[name$="-vorlage"]', '[id$="-titel"]', 'role=button[name="Drucken"]'],
  },
  'bild-fuer-den-status': {
    konto: 'redaktion',
    pfad: '/verwaltung/aushang',
    breite: 390,
    hoehe: 1500,
    schritt: async (page) => {
      await page.getByRole('radio', { name: 'Status & Story' }).check({ force: true });
      await page.waitForTimeout(500);
      await page.addStyleTag({ content: 'main p.max-w-einleitung{display:none!important}' });
    },
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 1230,
    marken: ['#aushang-termin', 'role=radio[name="Status & Story"]'],
  },
  'tuerschild-drucken': {
    konto: 'redaktion',
    pfad: '/verwaltung/druckwerkstatt',
    breite: 1280,
    hoehe: 1400,
    schritt: async (page) => {
      // Von der Wand mit den Vorlagen reicht hier das Türschild
      await page.addStyleTag({
        content:
          'main p.max-w-einleitung,.dw-wand > *:not(:nth-child(2)),main fieldset>.clear-both:has(>[role=group])>:not([role=group]),main fieldset>.clear-both:not(:has(>[role=group]))>:first-child{display:none!important}',
      });
      await page.getByRole('radio', { name: 'Türschild' }).check({ force: true });
      await page.waitForTimeout(600);
    },
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 1330,
    marken: [
      '.dw-wand label:nth-child(2)',
      'main fieldset [role=group] button',
      'role=radio[name="Zypresse"]',
      'role=button[name="Drucken"]',
    ],
  },
  'anzeige-runde': {
    konto: 'redaktion',
    pfad: '/verwaltung/anzeige',
    breite: 1280,
    hoehe: 1500,
    schritt: (page) => page.addStyleTag({ content: 'main p.max-w-einleitung,main > :first-child{display:none!important}' }),
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 640,
    marken: ['#anzeige-jetzt', 'role=link[name="Anzeige öffnen"]', '#anzeige-runde'],
  },
  'folie-anlegen': {
    konto: 'redaktion',
    pfad: '/verwaltung/anzeige/neu',
    breite: 1280,
    hoehe: 1800,
    schritt: async (page) => {
      await page.locator('[name=titelDe]').fill('Schuhe bitte ins Regal');
      await page.locator('[name=textDe]').fill('Dann kommen alle gut durch den Eingang.');
      await page.addStyleTag({ content: 'main form details,main form fieldset[id$="-wochentage"]{display:none!important}' });
    },
    ausschnitt: 'main form',
    hoechstens: 1200,
    marken: ['main form [name=art]', '[name=titelDe]', '[name=von]', 'role=button[name="Folie anlegen"]'],
  },
  'eingaenge-faecher': {
    konto: 'admin',
    pfad: '/verwaltung/eingaenge',
    breite: 390,
    hoehe: 1000,
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 760,
    marken: ['nav[aria-label="Fächer"] a', '.listenzeile-link'],
  },
  'kind-aufnehmen': {
    konto: 'admin',
    pfad: '/verwaltung/eingaenge?art=voranmeldung',
    breite: 390,
    async schritt(page) {
      await hinein(this, page, page.locator('.listenzeile-link'));
    },
    ausschnitt: '#aufnahme',
    hoechstens: 1200,
    marken: ['[name=gruppeId]', '[name=eltern1]', 'role=button[name="Aufnehmen"]'],
  },
  'nachricht-senden': {
    konto: 'redaktion',
    pfad: '/verwaltung/postfach/neu',
    breite: 1280,
    hoehe: 1500,
    schritt: async (page) => {
      await page.locator('[name=betreff]').fill('Schlüssel für den Saal');
      await page.locator('[name=text]').fill('Wer kann am Samstag um 9 Uhr aufschließen?');
      await page.locator('[name=text]').evaluate((e) => (e.style.height = '7rem'));
    },
    ausschnitt: 'main form',
    marken: ['[name=betreff]', '[id$="-empfaenger"] input', 'role=button[name="Senden"]'],
  },
  zettelbrett: {
    konto: 'admin',
    pfad: '/verwaltung/tickets',
    breite: 1280,
    hoehe: 1300,
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 900,
    marken: ['role=link[name="Neues Ticket"]', '[data-ablage=offen] button', '[data-ablage=in_bearbeitung] button'],
  },
  'newsletter-schreiben': {
    konto: 'admin',
    pfad: '/verwaltung/newsletter/neu',
    breite: 1280,
    hoehe: 1700,
    schritt: async (page) => {
      await page.locator('[name=themen]').nth(1).check({ force: true });
      await page.locator('[name=betreffDe]').fill('\u2002Drei Termine im Januar');
      await kurz(page, 1000);
    },
    ausschnitt: 'main form',
    hoechstens: 1020,
    marken: ['[name=themen]', '[name=betreffDe]', '[id$="-inhaltDe"] [role=group]', 'role=button[name="Entwurf anlegen"]'],
  },
  'gemeinde-im-blick': {
    konto: 'vorstand',
    pfad: '/verwaltung/gemeinde-im-blick',
    breite: 1280,
    hoehe: 1100,
    ausschnitt: 'main',
    rand: 16,
    hoechstens: 850,
    marken: ['nav[aria-label=Zeitraum] a', 'role=button[name="Bericht drucken"]'],
  },
  'person-einladen': {
    konto: 'admin',
    pfad: '/verwaltung/benutzer/einladen',
    breite: 1280,
    hoehe: 1800,
    schritt: async (page) => {
      await page.locator('[name=email]').fill('person@beispiel.example');
      await page.locator('[name=name]').fill('Person Beispiel');
      await page.locator('[name=rollen]').nth(1).check({ force: true });
      // Vier der neun Rollen reichen hier; die Organisationen braucht nur die Organisationsredaktion
      await page.addStyleTag({
        content:
          'main form fieldset:has([name=rollen]) label:nth-of-type(n+6),main form fieldset:has([name=rollen]) label:has([value=administration]),main form fieldset:not(:has([name=rollen])){display:none!important}',
      });
    },
    ausschnitt: 'main form',
    hoechstens: 1300,
    marken: ['[name=email]', '[name=name]', '[name=rollen][value=redaktion]', 'role=button[name="Einladung senden"]'],
  },
  'eltern-einladen': {
    konto: 'admin',
    pfad: '/verwaltung/gemeinde-konten/einladen',
    breite: 1280,
    hoehe: 1600,
    schritt: async (page) => {
      await page.locator('[name=name]').fill('Mutter Beispiel');
      await page.locator('[name=email]').fill('eltern@beispiel.example');
    },
    ausschnitt: 'main form',
    hoechstens: 1100,
    marken: ['[name=art]', '[name=name]', '[name=email]', '[name=lernendeId]', '[name=sprache]'],
  },
  'protokoll-filtern': {
    konto: 'admin',
    pfad: '/verwaltung/audit',
    breite: 1280,
    ausschnitt: 'section[aria-labelledby=audit-filter-titel]',
    marken: ['role=link[name="Heute"]', 'role=link[name="Alle Einblicke"]', 'section[aria-labelledby=audit-filter-titel] summary'],
  },
  'startklar-pruefen': {
    konto: 'admin',
    pfad: '/verwaltung/startklar',
    breite: 1280,
    ausschnitt: 'section[aria-labelledby=startklar-gesamt]',
    marken: ['#startklar-gesamt'],
  },
  'spendenkonto-eintragen': {
    konto: 'admin',
    pfad: '/verwaltung/einstellungen',
    breite: 1280,
    hoehe: 2300,
    schritt: async (page) => {
      await page.locator('[name=empfaenger]').fill('[Kontoinhaber wie bei der Bank]');
      await page.locator('[name=zweck0TitelDe]').fill('Neue Bücher für den Kurs');
      await page.locator('[name=zweck0Verwendungszweck]').fill('Spende Bücher');
      await page.addStyleTag({
        content:
          'section[aria-labelledby=einstellungen-spenden] details:nth-of-type(n+2),section[aria-labelledby=einstellungen-spenden] details div:has(>[name$="Tr"]),section[aria-labelledby=einstellungen-spenden] details div:has(>[name$="En"]){display:none!important}',
      });
    },
    ausschnitt: 'section[aria-labelledby=einstellungen-spenden]',
    hoechstens: 1200,
    marken: ['[name=empfaenger]', '[name=iban]', '[name=zweck0TitelDe]', 'role=button[name="Spenden speichern"]'],
  },
};
export default bilder;
