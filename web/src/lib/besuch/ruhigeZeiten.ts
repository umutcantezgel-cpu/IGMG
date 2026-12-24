import { hijriDatum } from '@/lib/gebetszeiten/hijri';
import { GEBETE, type Tageszeiten } from '@/lib/gebetszeiten/typen';

/**
 * Ruhige Zeiten für eine Führung (Welle 24): volle Stunden, zu denen offen ist, niemand betet und nichts stattfindet. Reine
 * Rechnung in Ortszeit. Es sind Vorschläge für eine Anfrage; ob es passt, sagt die Gemeinde.
 */
export type Oeffnung = { tage: readonly number[]; start: string; ende: string };
/** Termin eines Tages; ganztägig von 00:00 bis 24:00 */
export type Belegt = { datum: string; von: string; bis: string };
export type RuhigerTag = { datum: string; zeiten: string[] };
export type Vorschlag = { datum: string; zeit: string };
export const GRUPPEN = ['kindergarten', 'schulklasse', 'erwachsene', 'familie'] as const;
export type Gruppe = (typeof GRUPPEN)[number];

const DAUER = 60;
/** Abstand zu jeder Gebetszeit, davor und danach */
export const ABSTAND = 45;
const FRUEHESTENS = 9;
const SPAETESTENS = 19;
const FREITAG = 5;

const minuten = (zeit: string) => Number(zeit.slice(0, 2)) * 60 + Number(zeit.slice(3, 5));
const wochentag = (datum: string) => new Date(`${datum}T12:00:00Z`).getUTCDay();
const tageZwischen = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;

/** Letztes Drittel des Ramadan und die Bayram-Tage: Da ist das Haus voll. */
export function istVoll(datum: string): boolean {
  const { tag, monat } = hijriDatum(datum);
  return (monat === 9 && tag > 20) || (monat === 10 && tag <= 3) || (monat === 12 && tag >= 9 && tag <= 13);
}

/** Alle ruhigen Stunden je Tag; Tage ohne eine fehlen. Ohne gepflegte Öffnungszeiten bleibt die Liste leer. */
export function ruhigeZeiten({
  tage,
  oeffnung,
  belegt,
}: {
  tage: readonly (Tageszeiten & { datum: string })[];
  oeffnung: readonly Oeffnung[];
  belegt: readonly Belegt[];
}): RuhigerTag[] {
  return tage.flatMap((tag) => {
    const tagesNr = wochentag(tag.datum);
    const offen = oeffnung.filter((o) => o.start && o.ende && o.tage.includes(tagesNr));
    if (!offen.length || istVoll(tag.datum)) return [];
    const gesperrt: [number, number][] = [
      ...GEBETE.map((g): [number, number] => [minuten(tag[g]) - ABSTAND, minuten(tag[g]) + ABSTAND]),
      ...belegt.filter((b) => b.datum === tag.datum).map((b): [number, number] => [minuten(b.von), minuten(b.bis)]),
      ...(tagesNr === FREITAG ? [[11 * 60, 15 * 60] as [number, number]] : []),
    ];
    const zeiten: string[] = [];
    for (let stunde = FRUEHESTENS; stunde <= SPAETESTENS; stunde++) {
      const [von, bis] = [stunde * 60, stunde * 60 + DAUER];
      if (!offen.some((o) => minuten(o.start) <= von && bis <= minuten(o.ende))) continue;
      if (gesperrt.some(([a, b]) => von < b && a < bis)) continue;
      zeiten.push(`${String(stunde).padStart(2, '0')}:00`);
    }
    return zeiten.length ? [{ datum: tag.datum, zeiten }] : [];
  });
}

/** Wer vormittags in Kita oder Schule ist, kommt unter der Woche; alle anderen eher am Wochenende. Die liebste Stunde zuerst. */
const LIEBER = {
  kinder: { tage: [1, 2, 3, 4, 5], stunden: ['10:00', '09:00', '11:00'] },
  andere: { tage: [6, 0], stunden: ['11:00', '10:00', '15:00', '16:00', '14:00', '17:00'] },
} as const;

/** Drei Vorschläge für die nächsten vier Wochen, an drei verschiedenen Tagen, frühestens in vier Tagen. */
export function vorschlaege(tage: readonly RuhigerTag[], heute: string, gruppe: Gruppe | null): Vorschlag[] {
  const { tage: wochentage, stunden } = LIEBER[gruppe === 'erwachsene' || gruppe === 'familie' ? 'andere' : 'kinder'];
  const nah = tage.filter(({ datum }) => tageZwischen(heute, datum) >= 4 && tageZwischen(heute, datum) <= 28);
  const passt = nah.filter((t) => (wochentage as readonly number[]).includes(wochentag(t.datum)));
  const wahl: RuhigerTag[] = [];
  // Erst mit gut einer Woche Abstand (so auch verschiedene Wochentage), dann enger, zuletzt jeder ruhige Tag
  for (const [liste, luecke] of [
    [passt, 8],
    [passt, 5],
    [passt, 1],
    [nah, 1],
  ] as const)
    for (const t of liste) if (wahl.length < 3 && wahl.every((w) => Math.abs(tageZwischen(w.datum, t.datum)) >= luecke)) wahl.push(t);
  return wahl
    .sort((a, b) => a.datum.localeCompare(b.datum))
    .map(({ datum, zeiten }) => ({ datum, zeit: stunden.find((s) => zeiten.includes(s)) ?? zeiten[0]! }));
}
