import { hijriDatum, hijriText } from '@/lib/gebetszeiten/hijri';
import { tagPlus } from './raster';

/**
 * Ein eigener Tag im Mondjahr (Kalenderseite): Wann kehrt derselbe Hidschri-Tag wieder, wie viele Jahre sind nach Sonne und Mond
 * vergangen, und die nächsten Wiederkehren als Kalenderdatei, denn die Kalender der Telefone kennen kein Mondjahr. Reine Funktionen
 * für den Browser; das Datum verlässt ihn nicht. Berechnet nach demselben Kalender wie die Seite (`hijriDatum`). `MeinTag` lädt diese
 * Datei erst, wenn jemand das Feld benutzt: Der islamische Kalender kostet im Browser spürbar Rechenzeit (H-L01).
 */

/** Der nächste Tag ab `ab` mit demselben Hidschri-Tag und -Monat. Den 30. gibt es nicht jedes Jahr, dann zählt das Jahr, das ihn hat. */
export function naechsteWiederkehr(datum: string, ab: string): string {
  const { tag, monat } = hijriDatum(datum);
  let d = ab;
  for (;;) {
    const hier = hijriDatum(d);
    if (hier.monat === monat && hier.tag === tag) return d;
    // An den Anfang des nächsten Mondmonats; liegt der gesuchte weiter weg, gleich mehrere Monate überspringen (29 Tage je Monat)
    const weit = (monat - hier.monat + 12) % 12;
    d = weit === 0 && hier.tag < tag ? tagPlus(d, 1) : tagPlus(d, weit > 1 ? (weit - 1) * 29 : Math.max(1, 30 - hier.tag));
  }
}

/** Die nächsten `anzahl` Wiederkehren ab `ab` */
export function wiederkehren(datum: string, ab: string, anzahl: number): string[] {
  const tage: string[] = [];
  for (let d = ab; tage.length < anzahl; d = tagPlus(tage.at(-1)!, 1)) tage.push(naechsteWiederkehr(datum, d));
  return tage;
}

/** Volle Jahre von `datum` bis `heute`, nach der Sonne und nach dem Mond */
export function jahreSeit(datum: string, heute: string): { sonne: number; mond: number } {
  const voll = (a: { tag: number; monat: number; jahr: number }, b: typeof a) =>
    b.jahr - a.jahr - (b.monat < a.monat || (b.monat === a.monat && b.tag < a.tag) ? 1 : 0);
  const sonne = (d: string) => {
    const [jahr, monat, tag] = d.split('-').map(Number);
    return { tag, monat, jahr };
  };
  return { sonne: voll(sonne(datum), sonne(heute)), mond: voll(hijriDatum(datum), hijriDatum(heute)) };
}

/** Zeilen höchstens 75 Byte lang (RFC 5545); 36 Zeichen bleiben auch mit Umlauten und türkischen Buchstaben darunter */
const falte = (zeile: string) => zeile.match(/.{1,36}/gu)!.join('\r\n ');
const maskiere = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
const ohneStriche = (datum: string) => datum.replaceAll('-', '');

/** Ganztägige Termine als Kalenderdatei, im Browser gebaut */
export function wiederkehrIcal(titel: string, beschreibung: string, tage: readonly string[], heute: string): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//IGMG Wetzlar//Mondjahr//DE',
    ...tage.flatMap((d) => [
      'BEGIN:VEVENT',
      `UID:mondjahr-${d}-${tage[0]}@igmg-wetzlar`,
      `DTSTAMP:${ohneStriche(heute)}T000000Z`,
      `DTSTART;VALUE=DATE:${ohneStriche(d)}`,
      `DTEND;VALUE=DATE:${ohneStriche(tagPlus(d, 1))}`,
      `SUMMARY:${maskiere(titel)}`,
      `DESCRIPTION:${maskiere(beschreibung)}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ]
    .map((z) => `${falte(z)}\r\n`)
    .join('');
}

const langesDatum = (datum: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${datum}T12:00:00Z`),
  );

export type MeinTagAntwort = {
  tag: string;
  /** „Samstag, 12. Mai 1990“ */
  datum: string;
  hijri: string;
  wieder: { tag: string; datum: string };
  /** volle Jahre, nur bei einem Tag, der mindestens ein Mondjahr zurückliegt */
  seit: { sonne: number; mond: number } | null;
};

/** Alles, was die Kalenderseite zu einem eigenen Datum sagt. Ein Tag in der Zukunft kehrt erst nach sich selbst wieder. */
export function meinTag(tag: string, heute: string, locale: string): MeinTagAntwort {
  const wieder = naechsteWiederkehr(tag, tag >= heute ? tagPlus(tag, 1) : heute);
  const seit = tag < heute ? jahreSeit(tag, heute) : null;
  return {
    tag,
    datum: langesDatum(tag, locale),
    hijri: hijriText(tag, locale),
    wieder: { tag: wieder, datum: langesDatum(wieder, locale) },
    seit: seit && seit.mond > 0 ? seit : null,
  };
}

/** Zehn Wiederkehren als Kalenderdatei: der Hidschri-Tag ohne Jahr als Titel, das ursprüngliche Datum in der Beschreibung */
export function meinTagIcal(a: MeinTagAntwort, heute: string, rechnung: string): string {
  return wiederkehrIcal(a.hijri.replace(/,?\s*\d{4}.*$/, ''), `${a.datum}. ${rechnung}`, wiederkehren(a.tag, a.wieder.tag, 10), heute);
}
