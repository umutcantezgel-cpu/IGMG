// Beispielbetrieb der Vorführung (ADR 0052, ADR 0055): Eingänge, Tickets, Postfach und eine Hatim, damit die Verwaltung im
// Testzugang nicht leer steht. Nur im Bau ohne DATABASE_URL (scripts/vorfuehrung-vorbereiten.ts ruft `beispielbetrieb` auf).
// Alles ist als „[Beispiel]“ gekennzeichnet oder trägt den Nachnamen „Beispiel“; Adressen unter `.invalid`, Rufnummern mit
// 0000. Nichts davon erscheint auf der öffentlichen Website (die Hatim bleibt Entwurf).
import { asc, eq, gte, and } from 'drizzle-orm';
import kontaktTexte from '../messages/bereiche/kontaktformular.json';
import mitgliedTexte from '../messages/bereiche/mitglied.json';
import { schema, type holeDb } from '../src/lib/db';
import { berlinerDatum } from '../src/lib/gebetszeiten/naechstes';
import { sha256, verschluessele } from '../src/lib/krypto';
import { tagPlus } from '../src/lib/lernen/termine';
import { hoechstfristOffen } from '../src/lib/eingaenge/fristen';
import { vorfuehrung } from '../src/lib/vorfuehrung/modus';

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
      await db
        .insert(schema.einwilligung)
        .values(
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

  // Hatim als Entwurf: 17 von 30 Cüz gelesen, 6 übernommen – in der Verwaltung zu sehen, öffentlich nicht
  const [h] = await db
    .insert(schema.hatim)
    .values({
      titel: { de: '[Beispiel] Gemeinsame Hatim', tr: '[Örnek] Ortak hatim', en: '[Sample] Shared khatm' },
      beginn: tagPlus(heute, -12),
      ziel: tagPlus(heute, 18),
      oeffentlich: 'entwurf',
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
  return true;
}
