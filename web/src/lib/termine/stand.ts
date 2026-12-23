import { berlinerDatum, zeitpunkt } from '@/lib/gebetszeiten/naechstes';

/**
 * Wo ein Termin gerade steht, in Berliner Zeit und nur an seinem Tag: vorher „heute“, dann „läuft gerade“, danach „ist vorbei“.
 * Ohne Ende weiß niemand, wie lange er dauert: Dann heißt es ab dem Beginn bis Mitternacht nur „hat begonnen“.
 */
export type Stand = 'heute' | 'laeuft' | 'begonnen' | 'vorbei';

/** Zeitpunkte in Millisekunden; `bis` = null ohne bekanntes Ende */
export type Zeitraum = { von: number; bis: number | null };

const tagVon = (ms: number) => berlinerDatum(new Date(ms));

export function standVon(jetzt: number, { von, bis }: Zeitraum, ganztaegig = false): Stand | null {
  const heute = tagVon(jetzt);
  // Ein Ende um Mitternacht gehört noch zum Tag davor
  const letzter = tagVon(bis === null ? von : Math.max(von, bis - 1));
  if (ganztaegig) return heute >= tagVon(von) && heute <= letzter ? 'heute' : null;
  if (jetzt < von) return heute === tagVon(von) ? 'heute' : null;
  if (bis === null) return heute === letzter ? 'begonnen' : null;
  if (jetzt < bis) return 'laeuft';
  return heute === tagVon(von) || heute === letzter ? 'vorbei' : null;
}

const STUNDE = 3_600_000;
/** So viel früher als der Termin darf der erste Punkt liegen („Einlass“) */
const VORLAUF = 3 * STUNDE;

/**
 * Programmpunkte tragen nur eine Uhrzeit. Sie folgen einander: Liegt eine Uhrzeit vor der vorigen, ist der nächste Tag gemeint. Ein
 * Punkt dauert bis zum nächsten späteren, der letzte bis zum Ende des Termins.
 */
export function programmZeiten(beginn: string, ende: string | null, zeiten: readonly string[]): Zeitraum[] {
  let vorher = Date.parse(beginn) - VORLAUF;
  let tag = tagVon(vorher);
  const punkte = zeiten.map((zeit) => {
    let von = zeitpunkt(tag, zeit).getTime();
    if (von < vorher) {
      tag = tagVon(zeitpunkt(tag, '12:00').getTime() + 24 * STUNDE);
      von = zeitpunkt(tag, zeit).getTime();
    }
    vorher = von;
    return von;
  });
  const schluss = ende ? Date.parse(ende) : null;
  return punkte.map((von, i) => {
    const naechster = punkte.slice(i + 1).find((z) => z > von);
    return { von, bis: naechster ?? (schluss !== null && schluss > von ? schluss : null) };
  });
}
