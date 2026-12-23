import { datumLang, uhrzeit, uhrzeitNackt } from '@/lib/i18n/format';
import { BEGINN_OHNE_ZEIT, ENDE_OHNE_ZEIT, zeitpunkt } from '@/lib/validierung/ankuendigung';

/** Die vier Zeitfelder des Formulars; leere Felder heißen „ab sofort“ und „ohne Ende“ */
export type Zeitfelder = Readonly<Record<string, string>>;

export type Laufzeit = {
  /** „Di., 5. Januar 2027, 18:00 Uhr“; `null` = ab sofort */
  von: string | null;
  /** „Fr., 8. Januar 2027“ (bis Tagesende) oder mit Uhrzeit; `null` = ohne Ende */
  bis: string | null;
  /** verkehrt: Ende vor Beginn · vorbei: Ende schon vergangen · bald: Beginn steht noch bevor · offen: läuft */
  lage: 'verkehrt' | 'vorbei' | 'bald' | 'offen';
};

/** Zeitpunkt aus Datum und Uhrzeit; ohne Uhrzeit gelten Tagesanfang und Tagesende wie beim Speichern. */
function lies(datum: string | undefined, zeit: string | undefined, ohneZeit: string): Date | null {
  if (!datum || !/^\d{4}-\d{2}-\d{2}$/.test(datum)) return null;
  const d = zeitpunkt(datum, /^\d{2}:\d{2}$/.test(zeit ?? '') ? zeit! : ohneZeit);
  return Number.isNaN(d.getTime()) ? null : d;
}

const OHNE_ZEIT = { von: BEGINN_OHNE_ZEIT, bis: ENDE_OHNE_ZEIT } as const;

/** Datum in Worten. Tagesanfang und Tagesende brauchen keine Uhrzeit: „bis Freitag“ schließt den Freitag ein. */
export function inWorten(d: Date, seite: 'von' | 'bis', datum: (d: Date) => string = (x) => datumLang(x, 'de')): string {
  return uhrzeitNackt(d, 'de') === OHNE_ZEIT[seite] ? datum(d) : `${datum(d)}, ${uhrzeit(d, 'de')}`;
}

/** Wie lange die Ankündigung auf der Website zu sehen ist, so wie es gerade im Formular steht. */
export function laufzeit(w: Zeitfelder, jetzt: Date | null): Laufzeit {
  const beginn = lies(w.sichtbarAbDatum, w.sichtbarAbZeit, BEGINN_OHNE_ZEIT);
  const ende = lies(w.laeuftAbDatum, w.laeuftAbZeit, ENDE_OHNE_ZEIT);
  const lage =
    beginn && ende && ende <= beginn
      ? 'verkehrt'
      : ende && jetzt && ende <= jetzt
        ? 'vorbei'
        : beginn && jetzt && beginn > jetzt
          ? 'bald'
          : 'offen';
  return {
    // Ein Beginn, der schon vorbei ist, bleibt stehen: So sieht man, seit wann sie läuft
    von: beginn ? inWorten(beginn, 'von') : null,
    bis: ende ? inWorten(ende, 'bis') : null,
    lage,
  };
}
