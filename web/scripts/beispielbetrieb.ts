// Beispielbetrieb der Vorführung (ADR 0052, ADR 0055): Eingänge, Tickets, Postfach, eine Hatim und Dienste, damit die Verwaltung
// im Testzugang nicht leer steht. Nur im Bau ohne DATABASE_URL (scripts/vorfuehrung-vorbereiten.ts ruft `beispielbetrieb` auf).
// Alles ist als „[Beispiel]“ gekennzeichnet oder trägt den Nachnamen „Beispiel“; Adressen unter `.invalid`, Rufnummern mit
// 0000. Öffentlich erscheinen davon nur Zahlen: die Dienste („Mithelfen“, dort steht „Beispiel“ daneben) und die Hatim („[Beispiel]“).
import { randomUUID } from 'node:crypto';
import { asc, eq, gte, and } from 'drizzle-orm';
import kontaktTexte from '../messages/bereiche/kontaktformular.json';
import mitgliedTexte from '../messages/bereiche/mitglied.json';
import tafelTexte from '../messages/bereiche/tafel.json';
import { schema, type holeDb } from '../src/lib/db';
import { type Abstand, baueReihe } from '../src/lib/ehrenamt/reihe';
import type { DienstSymbol, Speise } from '../src/lib/ehrenamt/symbole';
import { berlinerDatum, uhrzeitBerlin } from '../src/lib/gebetszeiten/naechstes';
import { sha256, verschluessele } from '../src/lib/krypto';
import { tagPlus, wochentag } from '../src/lib/lernen/termine';
import { hoechstfristOffen } from '../src/lib/eingaenge/fristen';
import { stichprobenGroesse, stichprobenSaat, ziehe } from '../src/lib/lernapp/stichprobe';
import { vorfuehrung } from '../src/lib/vorfuehrung/modus';
import { kandidaten, ladeEinheit, standVon } from '../src/server/queries/lernapp/sprachpruefung';

type Db = ReturnType<typeof holeDb>;
export type NeuerEingang = {
  art: (typeof schema.eingangArtEnum.enumValues)[number];
  status: (typeof schema.eingangStatusEnum.enumValues)[number];
  /** Alter in Stunden */
  vor: number;
  sprache?: 'de' | 'tr' | 'en';
  bezugId?: string | null;
  anzahl?: number;
  daten: Record<string, unknown>;
  einwilligungen: { schluessel: string; text: string }[];
  notiz?: string;
};

const vorStunden = (n: number) => new Date(Date.now() - n * 3_600_000);
const mail = (name: string) => `${name}@beispiel.invalid`;

function eingaenge(veranstaltungId: string | null): NeuerEingang[] {
  const zumKontakt = [{ schluessel: 'kontaktformular.einwilligung', text: kontaktTexte.de.kontaktformular.einwilligung }];
  const zurMitgliedschaft = [
    { schluessel: 'mitgliedsantrag.einwilligung.datenschutz', text: mitgliedTexte.de.mitglied.einwilligung.datenschutzText },
  ];
  return [
    {
      art: 'veranstaltungsanmeldung',
      status: 'neu',
      vor: 7,
      bezugId: veranstaltungId,
      anzahl: 4,
      daten: {
        veranstaltungId,
        sprache: 'de',
        name: 'Familie Beispiel',
        email: mail('familie'),
        telefon: '0000 200103',
        personen: 4,
        einwilligung: 'ja',
      },
      einwilligungen: [],
    },
    {
      art: 'mitgliedsantrag',
      status: 'neu',
      vor: 31,
      daten: {
        sprache: 'de',
        vorname: 'Harun',
        nachname: 'Beispiel',
        email: mail('harun'),
        telefon: '0000 200104',
        adresse: '[Beispielstraße 2]',
        stadt: '[Beispielort]',
        altersgruppe: '30-40',
        geschlecht: 'm',
        interessen: ['prayer', 'youth', 'charity'],
        erfahrung: '',
        motivation: '[Beispiel] Ich möchte in der Jugendarbeit mithelfen.',
        newsletter: true,
        datenschutz: 'ja',
      },
      einwilligungen: zurMitgliedschaft,
    },
    {
      art: 'kontakt',
      status: 'neu',
      vor: 12,
      daten: {
        name: 'Frau Beispiel (Schule)',
        email: mail('schule'),
        telefon: '',
        betreff: '[Beispiel] Besuch mit der Klasse 6b',
        nachricht: 'Guten Tag,\n\nwir würden Ihre Moschee gern mit 24 Kindern besuchen. Wann passt es Ihnen?\n\nMit freundlichen Grüßen',
        einwilligung: 'ja',
      },
      einwilligungen: zumKontakt,
    },
    {
      art: 'kontakt',
      status: 'erledigt',
      vor: 120,
      daten: {
        name: 'Herr Beispiel',
        email: mail('nachbar'),
        telefon: '',
        betreff: '[Beispiel] Parken am Freitag',
        nachricht: 'Hallo zusammen, wann ist am Freitag am meisten los? Danke!',
        einwilligung: 'ja',
      },
      einwilligungen: zumKontakt,
      notiz: '[Beispiel] Am Telefon beantwortet.',
    },
  ];
}

/** Eingänge wie aus den Formularen: verschlüsselt, mit Einwilligungen, Löschfrist und Notiz. */
export async function schreibeEingaenge(db: Db, liste: readonly NeuerEingang[], bearbeiter: string | null) {
  for (const e of liste) {
    if (e.art === 'veranstaltungsanmeldung' && !e.bezugId) continue;
    const erstelltAm = vorStunden(e.vor);
    const paket = verschluessele(e.daten);
    const [z] = await db
      .insert(schema.eingang)
      .values({
        art: e.art,
        status: e.status,
        sprache: e.sprache ?? 'de',
        bezugId: e.bezugId ?? null,
        anzahl: e.anzahl ?? 1,
        datenVerschluesselt: paket.daten,
        schluesselId: paket.schluesselId,
        erstelltAm,
        erledigtAm: e.status === 'erledigt' ? vorStunden(e.vor - 20) : null,
        loeschenAb: hoechstfristOffen(erstelltAm),
        bearbeitetVon: e.status === 'neu' ? null : bearbeiter,
      })
      .returning({ id: schema.eingang.id });
    if (e.einwilligungen.length)
      await db.insert(schema.einwilligung).values(
        e.einwilligungen.map((w) => ({
          eingangId: z.id,
          textSchluessel: w.schluessel,
          textVersion: sha256(w.text),
          sprache: 'de',
          erteiltAm: erstelltAm,
        })),
      );
    if (e.notiz) {
      const n = verschluessele(e.notiz);
      await db.insert(schema.eingangNotiz).values({
        eingangId: z.id,
        textVerschluesselt: n.daten,
        schluesselId: n.schluesselId,
        autorId: bearbeiter,
        erstelltAm: vorStunden(Math.max(1, e.vor - 6)),
      });
    }
  }
}

const TICKETS = [
  {
    titel: '[Beispiel] Lampe im Treppenhaus flackert',
    beschreibung: 'Zweite Lampe von oben. Bitte vor dem Wochenende tauschen.',
    prioritaet: 'hoch',
    status: 'offen',
    kategorie: 'Haus',
    vor: 5,
  },
  {
    titel: '[Beispiel] Neue Rahlen für den Kinderkurs',
    beschreibung: 'Sechs Stück fehlen. Zwei Angebote liegen im Büro.',
    prioritaet: 'mittel',
    status: 'in_bearbeitung',
    kategorie: 'Bildung',
    vor: 52,
  },
  {
    titel: '[Beispiel] Mikrofon am Freitag zu leise',
    beschreibung: 'Hinten im Raum kaum zu hören.',
    prioritaet: 'dringend',
    status: 'in_bearbeitung',
    kategorie: 'Technik',
    vor: 29,
  },
  {
    titel: '[Beispiel] Aushang im Schaukasten erneuern',
    beschreibung: 'Neuer Aushang kommt aus der Druckwerkstatt.',
    prioritaet: 'niedrig',
    status: 'geloest',
    kategorie: 'Haus',
    vor: 140,
  },
] as const;

/** Füllt die leere Vorführung einmal; `konten` sind die Kennungen der Testzugänge (Benutzername → Benutzer). */
export async function beispielbetrieb(
  db: Db,
  konten: Record<'admin' | 'vorstand' | 'bildung' | 'mitglieder' | 'imam', string>,
): Promise<boolean> {
  if (!vorfuehrung()) throw new Error('Beispielbetrieb nur in der Vorführung.');
  const [schon] = await db.select({ id: schema.ticket.id }).from(schema.ticket).limit(1);
  if (schon) return false;
  const heute = berlinerDatum(new Date());
  const [termin] = await db
    .select({ id: schema.veranstaltung.id })
    .from(schema.veranstaltung)
    .where(and(eq(schema.veranstaltung.status, 'veroeffentlicht'), gte(schema.veranstaltung.beginn, new Date())))
    .orderBy(asc(schema.veranstaltung.beginn))
    .limit(1);

  await schreibeEingaenge(db, eingaenge(termin?.id ?? null), konten.admin);

  for (const t of TICKETS)
    await db.insert(schema.ticket).values({
      titel: t.titel,
      beschreibung: t.beschreibung,
      kategorie: t.kategorie,
      prioritaet: t.prioritaet,
      status: t.status,
      erstelltVon: konten.vorstand,
      zugewiesenAn: t.status === 'offen' ? null : konten.admin,
      erstelltAm: vorStunden(t.vor),
      geschlossenAm: t.status === 'geloest' ? vorStunden(t.vor - 48) : null,
    });

  const [u] = await db
    .insert(schema.unterhaltung)
    .values({
      betreff: '[Beispiel] Raumplan für das neue Schuljahr',
      erstelltVon: konten.bildung,
      erstelltAm: vorStunden(26),
      letzteNachrichtAm: vorStunden(2),
    })
    .returning({ id: schema.unterhaltung.id });
  await db.insert(schema.unterhaltungTeilnehmer).values([
    { unterhaltungId: u.id, benutzerId: konten.admin, gelesenBis: vorStunden(20) },
    { unterhaltungId: u.id, benutzerId: konten.bildung, gelesenBis: vorStunden(1) },
    { unterhaltungId: u.id, benutzerId: konten.vorstand, gelesenBis: vorStunden(1) },
  ]);
  await db.insert(schema.postfachNachricht).values([
    {
      unterhaltungId: u.id,
      absenderId: konten.bildung,
      text: 'Samstags wird es eng: zwei Gruppen, ein Raum. Können wir den großen Raum bis 16 Uhr haben?',
      erstelltAm: vorStunden(26),
    },
    { unterhaltungId: u.id, absenderId: konten.admin, text: 'Ja, passt. Ich trage es im Lehrplan ein.', erstelltAm: vorStunden(20) },
    {
      unterhaltungId: u.id,
      absenderId: konten.vorstand,
      text: 'Super. Die neuen Rahlen kommen auch in den Raum.',
      erstelltAm: vorStunden(2),
    },
  ]);

  // Laufende Hatim, öffentlich: 17 von 30 Cüz gelesen, 6 übernommen, 7 frei. Eltern und Lehrkraft haben noch keinen Cüz, damit man
  // sich in der Vorführung selbst einen nehmen kann
  const [h] = await db
    .insert(schema.hatim)
    .values({
      titel: { de: '[Beispiel] Gemeinsame Hatim', tr: '[Örnek] Ortak hatim', en: '[Sample] Shared khatm' },
      beginn: tagPlus(heute, -12),
      ziel: tagPlus(heute, 18),
      oeffentlich: 'veroeffentlicht',
      erstelltVon: konten.imam,
    })
    .returning({ id: schema.hatim.id });
  const lesende = Object.values(konten);
  await db.insert(schema.hatimTeil).values(
    Array.from({ length: 30 }, (_, i) => {
      const gelesen = i < 14 || [16, 19, 22].includes(i);
      const vergeben = gelesen || [14, 15, 17, 20, 25, 29].includes(i);
      return {
        hatimId: h.id,
        cuz: i + 1,
        benutzerId: vergeben ? lesende[i % lesende.length] : null,
        vergebenAm: vergeben ? vorStunden(280 - i * 4) : null,
        gelesenAm: gelesen ? vorStunden(200 - i * 6) : null,
      };
    }),
  );
  await beispieldienste(db, konten);
  await beispielsprachpruefung(db, konten.admin);
  return true;
}

/**
 * Sprachprüfung der Lern-App (ADR 0041): Der Testzugang der Administration prüft Türkisch und hat eine Stichprobe offen, ohne Urteil.
 * Gezogen wird wie in `stichprobeZiehen`; ohne importierte Inhalte bleibt die Liste leer.
 */
async function beispielsprachpruefung(db: Db, admin: string) {
  await db.insert(schema.lernappPrueferSprache).values({ benutzerId: admin, sprache: 'tr', ebene: 'sehr_gut' }).onConflictDoNothing();
  const einheit = await ladeEinheit('tr.a1.e01');
  const k = einheit ? await kandidaten(einheit.schluessel, 'zieltext') : [];
  if (!einheit || !k.length) return;
  const stand = standVon(k);
  const saat = stichprobenSaat({ einheit: einheit.schluessel, art: 'zieltext', richtung: null, einheitHash: stand, runde: 1 });
  const auswahl = ziehe(
    k.map((x) => x.schluessel),
    { saat, groesse: stichprobenGroesse({ art: 'zieltext', sprache: 'tr', einlauf: true, gesamt: k.length }) },
  );
  await db.insert(schema.lernappStichprobe).values({
    einheitId: einheit.id,
    sprache: 'tr',
    art: 'zieltext',
    einlauf: true,
    seed: saat,
    groesse: auswahl.length,
    auswahl,
    einheitHash: stand,
  });
}

/**
 * Die gemeinsame Tafel (Welle 30): ein ausdrücklich als Beispiel benannter Termin in gut zwei Wochen, weit genug weg, um nicht als
 * nächster Termin der Gemeinde dazustehen, mit halb gedecktem Tisch. Kein Termin der Gemeinde bekommt eine erfundene Tafel.
 */
async function beispieltafel(
  db: Db,
  konten: Record<'admin' | 'vorstand' | 'bildung' | 'mitglieder' | 'imam', string>,
  weitere: Record<'eltern' | 'lehrkraft', string | null>,
): Promise<{ id: string; beginn: Date }> {
  const slug = 'beispiel-gemeinsames-fruehstueck';
  let datum = tagPlus(berlinerDatum(new Date()), 15);
  while (wochentag(datum) !== 0) datum = tagPlus(datum, 1);
  const [{ beginn, ende }] = baueReihe({ datum, von: '10:00', bis: '13:00', abstand: 'einmal' });
  const [da] = await db
    .select({ id: schema.veranstaltung.id, beginn: schema.veranstaltung.beginn })
    .from(schema.veranstaltung)
    .where(eq(schema.veranstaltung.slug, slug));
  if (da) return da;
  const [termin] = await db
    .insert(schema.veranstaltung)
    .values({
      slug,
      titel: { de: '[Beispiel] Gemeinsames Frühstück', tr: '[Örnek] Ortak kahvaltı', en: '[Sample] Breakfast together' },
      kurztext: {
        de: '[Beispiel] Alle bringen etwas mit, wir decken zusammen.',
        tr: '[Örnek] Herkes bir şey getirir, sofrayı birlikte kurarız.',
        en: '[Sample] Everyone brings something, we set the table together.',
      },
      kategorie: 'gemeinde',
      status: 'veroeffentlicht',
      istBeispiel: true,
      beginn,
      ende,
    })
    .returning({ id: schema.veranstaltung.id, beginn: schema.veranstaltung.beginn });

  const { admin, vorstand, bildung, mitglieder, imam } = konten;
  const { eltern, lehrkraft } = weitere;
  const gedecke: { speise: Speise; teller: number; ohneKonto?: number; zusagen: (string | null)[] }[] = [
    { speise: 'datteln', teller: 2, zusagen: [imam, vorstand] },
    { speise: 'suppe', teller: 3, zusagen: [bildung] },
    { speise: 'salat', teller: 4, zusagen: [mitglieder, eltern] },
    { speise: 'warmes', teller: 5, ohneKonto: 1, zusagen: [admin, lehrkraft] },
    { speise: 'brot', teller: 4, ohneKonto: 2, zusagen: [mitglieder] },
    { speise: 'suesses', teller: 4, zusagen: [vorstand, admin, bildung] },
    { speise: 'obst', teller: 3, zusagen: [] },
    { speise: 'getraenke', teller: 4, zusagen: [admin] },
  ];
  const serie = randomUUID();
  for (const [i, g] of gedecke.entries()) {
    const [z] = await db
      .insert(schema.dienst)
      .values({
        titel: {
          de: tafelTexte.de.tafel.speise[g.speise],
          tr: tafelTexte.tr.tafel.speise[g.speise],
          en: tafelTexte.en.tafel.speise[g.speise],
        },
        symbol: g.speise,
        status: 'veroeffentlicht',
        serie,
        beginn,
        ende,
        plaetze: g.teller,
        ohneKonto: g.ohneKonto ?? 0,
        veranstaltungId: termin.id,
      })
      .returning({ id: schema.dienst.id });
    const eintraege = g.zusagen.flatMap((benutzerId, j) =>
      benutzerId ? [{ dienstId: z.id, benutzerId, eingetragenAm: vorStunden(20 + i * 7 + j * 11) }] : [],
    );
    if (eintraege.length) await db.insert(schema.dienstEintrag).values(eintraege);
  }
  return termin;
}

/**
 * Dienste an der Wand (Ehrenamt): jede Lage einmal, von „alle da“ bis „fällt aus“. Alle Tage zählen ab dem Bautag; zwölf Wochen,
 * weil die Testadresse zwischen zwei Auslieferungen altert (ADR 0052 Nr. 10). Es sagen nur vorhandene Beispielkonten zu.
 */
export async function beispieldienste(db: Db, konten: Record<'admin' | 'vorstand' | 'bildung' | 'mitglieder' | 'imam', string>) {
  const kontoVon = async (email: string) =>
    (await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, email)))[0]?.id ?? null;
  const [eltern, lehrkraft] = await Promise.all([kontoVon(mail('eltern')), kontoVon(mail('lehrkraft'))]);
  const heute = berlinerDatum(new Date());
  /** nächster Freitag (5), Samstag (6) …, frühestens morgen */
  const naechster = (tag: number) => {
    let d = tagPlus(heute, 1);
    while (wochentag(d) !== tag) d = tagPlus(d, 1);
    return d;
  };
  const termin = await beispieltafel(db, konten, { eltern, lehrkraft });

  type Beispiel = {
    titel: { de: string; tr: string; en: string };
    beschreibung?: { de: string; tr: string; en: string };
    symbol: DienstSymbol;
    datum: string;
    von: string;
    bis: string;
    abstand?: Abstand;
    mal?: number;
    plaetze: number;
    ohneKonto?: number;
    faelltAus?: boolean;
    termin?: string;
    /** Zusagen je Woche: erste, zweite … */
    zusagen: (string | null)[][];
  };
  const dienste: Beispiel[] = [
    {
      titel: { de: '[Beispiel] Teedienst', tr: '[Örnek] Çay görevi', en: '[Sample] Tea duty' },
      beschreibung: {
        de: '[Beispiel] Tee kochen, ausschenken, Gläser spülen. Treffpunkt in der Küche.',
        tr: '[Örnek] Çay demlemek, dağıtmak, bardakları yıkamak. Buluşma yeri mutfak.',
        en: '[Sample] Make tea, serve it, wash the glasses. Meet in the kitchen.',
      },
      symbol: 'tee',
      datum: naechster(5),
      von: '12:30',
      bis: '14:30',
      abstand: 'woche',
      mal: 12,
      plaetze: 4,
      zusagen: [[eltern, konten.mitglieder], [konten.vorstand]],
    },
    {
      titel: { de: '[Beispiel] Putzen', tr: '[Örnek] Temizlik', en: '[Sample] Cleaning' },
      symbol: 'putzen',
      datum: naechster(6),
      von: '10:00',
      bis: '12:00',
      abstand: 'woche',
      mal: 12,
      plaetze: 3,
      zusagen: [],
    },
    {
      titel: { de: '[Beispiel] Küche', tr: '[Örnek] Mutfak', en: '[Sample] Kitchen' },
      symbol: 'kueche',
      datum: naechster(0),
      von: '14:00',
      bis: '17:00',
      abstand: 'zweiwochen',
      mal: 6,
      plaetze: 5,
      ohneKonto: 2,
      zusagen: [[konten.vorstand, konten.bildung, lehrkraft]],
    },
    {
      titel: { de: '[Beispiel] Aufschließen', tr: '[Örnek] Kapı açma', en: '[Sample] Opening up' },
      symbol: 'schluessel',
      datum: tagPlus(heute, 3),
      von: '17:30',
      bis: '18:00',
      plaetze: 1,
      zusagen: [],
    },
    {
      titel: { de: '[Beispiel] Regal reparieren', tr: '[Örnek] Raf tamiri', en: '[Sample] Mending a shelf' },
      symbol: 'handwerk',
      datum: tagPlus(heute, 5),
      von: '18:00',
      bis: '20:00',
      plaetze: 2,
      faelltAus: true,
      zusagen: [[eltern]],
    },
    {
      titel: { de: '[Beispiel] Stühle aufbauen', tr: '[Örnek] Sandalye dizme', en: '[Sample] Setting up chairs' },
      symbol: 'aufbau',
      datum: berlinerDatum(termin.beginn),
      von: uhrzeitBerlin(new Date(termin.beginn.getTime() - 3_600_000)),
      bis: uhrzeitBerlin(termin.beginn),
      plaetze: 8,
      termin: termin.id,
      zusagen: [[konten.admin, konten.mitglieder, konten.imam]],
    },
  ];
  for (const b of dienste) {
    const letzter = tagPlus(b.datum, ((b.mal ?? 1) - 1) * (b.abstand === 'zweiwochen' ? 14 : 7));
    const reihe = baueReihe({ datum: b.datum, von: b.von, bis: b.bis, abstand: b.abstand ?? 'einmal', letzter });
    const serie = reihe.length > 1 ? randomUUID() : null;
    const neu = await db
      .insert(schema.dienst)
      .values(
        reihe.map((tag, i) => ({
          titel: b.titel,
          beschreibung: b.beschreibung,
          symbol: b.symbol,
          status: 'veroeffentlicht' as const,
          serie,
          beginn: tag.beginn,
          ende: tag.ende,
          plaetze: b.plaetze,
          ohneKonto: i ? 0 : (b.ohneKonto ?? 0),
          abgesagtAm: b.faelltAus ? vorStunden(5) : null,
          veranstaltungId: i ? null : b.termin,
        })),
      )
      .returning({ id: schema.dienst.id, beginn: schema.dienst.beginn });
    neu.sort((x, y) => x.beginn.getTime() - y.beginn.getTime());
    const eintraege = b.zusagen.flatMap((woche, i) =>
      woche.flatMap((benutzerId, j) =>
        benutzerId ? [{ dienstId: neu[i].id, benutzerId, eingetragenAm: vorStunden(30 + i * 9 + j * 5) }] : [],
      ),
    );
    if (eintraege.length) await db.insert(schema.dienstEintrag).values(eintraege);
  }
}
