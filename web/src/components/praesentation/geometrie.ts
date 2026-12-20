/**
 * Reine Rechnungen der Selbstpräsentation (ADR 0053): wohin gescrollt wird und welcher Teil eines Elements im Rahmen
 * sichtbar ist. Ohne DOM, damit sie im Unit-Test laufen.
 */

export type Kasten = { links: number; oben: number; breite: number; hoehe: number };

/**
 * Scrollposition, die ein Element in den freien Bereich des Rahmens bringt – zwischen festem Seitenkopf (`kopf`) und dem,
 * was unten von der Untertitel-Leiste verdeckt ist (`unten`). Passt das Element hinein, steht es in der Mitte des freien
 * Bereichs; ist es höher, beginnt es knapp unter dem Kopf. Nie über den Seitenanfang oder das Seitenende hinaus. Was schon
 * ganz zu sehen ist, bleibt stehen (kein unnötiges Scrollen, die Seite oben bleibt oben).
 */
export function scrollZiel({
  elementOben,
  elementHoehe,
  fensterHoehe,
  seitenHoehe,
  kopf,
  unten,
  aktuell,
}: {
  /** Oberkante des Elements, gemessen vom Seitenanfang (nicht vom sichtbaren Ausschnitt). */
  elementOben: number;
  elementHoehe: number;
  fensterHoehe: number;
  seitenHoehe: number;
  kopf: number;
  unten: number;
  /** Jetzige Scrollposition: Steht das Element schon ganz im freien Bereich, bleibt die Seite, wo sie ist. */
  aktuell?: number;
}): number {
  if (
    aktuell !== undefined &&
    elementOben - aktuell >= kopf &&
    elementOben + elementHoehe - aktuell <= fensterHoehe - unten
  )
    return aktuell;
  const frei = Math.max(120, fensterHoehe - kopf - unten);
  const ziel = elementHoehe <= frei ? elementOben - kopf - (frei - elementHoehe) / 2 : elementOben - kopf - 16;
  const hoechstens = Math.max(0, seitenHoehe - fensterHoehe);
  return Math.round(Math.min(Math.max(0, ziel), hoechstens));
}

/**
 * Der sichtbare Teil eines Elements im Rahmen, in Koordinaten der Präsentationsseite: `element` relativ zum Ausschnitt
 * des Rahmens, `rahmen` relativ zur Präsentationsseite. `abstand` legt einen Rand um das Element. `null`, wenn nichts
 * davon sichtbar ist.
 */
export function sichtbarerKasten(element: Kasten, rahmen: Kasten, abstand = 8): Kasten | null {
  const links = Math.max(rahmen.links + 2, rahmen.links + element.links - abstand);
  const oben = Math.max(rahmen.oben + 2, rahmen.oben + element.oben - abstand);
  const rechts = Math.min(rahmen.links + rahmen.breite - 2, rahmen.links + element.links + element.breite + abstand);
  const unten = Math.min(rahmen.oben + rahmen.hoehe - 2, rahmen.oben + element.oben + element.hoehe + abstand);
  if (rechts - links < 8 || unten - oben < 8) return null;
  return { links, oben, breite: rechts - links, hoehe: unten - oben };
}

/** Pfad und Suche einer Adresse ohne Ursprung, zum Vergleich mit dem Ziel eines Schritts („/tr“ = „/tr/“). */
export function gleicherPfad(aktuell: string, ziel: string): boolean {
  const ohneSchraegstrich = (p: string) => (p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p);
  return ohneSchraegstrich(aktuell) === ohneSchraegstrich(ziel);
}
