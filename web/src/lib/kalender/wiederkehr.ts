import { hijriDatum } from '@/lib/gebetszeiten/hijri';
import { tagPlus } from './raster';

/**
 * Ein eigener Tag im Mondjahr (Kalenderseite): Wann kehrt derselbe Hidschri-Tag wieder, wie viele Jahre sind nach Sonne und Mond
 * vergangen, und die nächsten Wiederkehren als Kalenderdatei, denn die Kalender der Telefone kennen kein Mondjahr. Reine Funktionen
 * für den Browser; das Datum verlässt ihn nicht. Berechnet nach demselben Kalender wie die Seite (`hijriDatum`).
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
