/**
 * Rechnung hinter dem Hifz-Band (Welle 28): Aus einzelnen Einträgen „Sure, von Vers, bis Vers“ wird je Sure der letzte Stand je Vers.
 * Das Band zeigt, was eingetragen ist – ob ein Kind etwas kann, steht hier nirgends. Reine Funktionen für Server und Browser.
 */

export type Hifzstueck = { von: number; bis: number; bewertung: number | null; datum: string };
export type Versspanne = { von: number; bis: number };
export type Hifzsure = { nr: number; stuecke: Hifzstueck[] };
/** Jüngste Sure zuerst; `stuecke` nach Versen geordnet und ohne Überschneidung */
export type Hifzstand = { suren: Hifzsure[]; letzte: (Versspanne & { sure: number }) | null };
export type Hifzeintrag = { sure: number; vonVers: number; bisVers: number; bewertung: number | null; datum: string; verse: number };

/** Ohne früheren Eintrag beginnt das Band mit drei Versen; länger als zehn schlägt es nie vor */
const ANFANG = 3;
const LAENGSTES = 10;

/** Ein neues Stück deckt zu, was vorher an derselben Stelle stand; was übersteht, bleibt mit seinem alten Stand liegen */
export function legeAuf(stuecke: readonly Hifzstueck[], neu: Hifzstueck): Hifzstueck[] {
  const reste = stuecke.flatMap((s) => [
    ...(s.von < neu.von ? [{ ...s, bis: Math.min(s.bis, neu.von - 1) }] : []),
    ...(s.bis > neu.bis ? [{ ...s, von: Math.max(s.von, neu.bis + 1) }] : []),
  ]);
  return [...reste, neu].sort((a, b) => a.von - b.von);
}

/** Zusammenhängende Verse ohne Rücksicht auf Tag und Bewertung */
export function eingetragen(stuecke: readonly Versspanne[]): Versspanne[] {
  const liste: Versspanne[] = [];
  for (const { von, bis } of [...stuecke].sort((a, b) => a.von - b.von)) {
    const l = liste.at(-1);
    if (l && von <= l.bis + 1) l.bis = Math.max(l.bis, bis);
    else liste.push({ von, bis });
  }
  return liste;
}

export const istEingetragen = (stuecke: readonly Versspanne[], vers: number) => stuecke.some((s) => s.von <= vers && vers <= s.bis);

export function istGanz(stuecke: readonly Versspanne[], verse: number): boolean {
  const [e, ...rest] = eingetragen(stuecke);
  return !!e && !rest.length && e.von <= 1 && e.bis >= verse;
}

/**
 * Das nächste Stück: hinter dem zuletzt eingetragenen Vers und so lang wie beim letzten Mal. Steht dort schon etwas (Wiederholung),
 * beginnt es in der ersten Lücke; in Eingetragenes ragt es nicht hinein. `null`, wenn die Sure ganz eingetragen ist.
 */
export function naechstesStueck(stuecke: readonly Versspanne[], verse: number, letztes?: Versspanne | null): Versspanne | null {
  const teile = eingetragen(stuecke);
  const frei = (v: number) => v >= 1 && v <= verse && !istEingetragen(teile, v);
  let von = letztes && frei(letztes.bis + 1) ? letztes.bis + 1 : 1;
  while (von <= verse && !frei(von)) von++;
  if (von > verse) return null;
  const laenge = letztes ? Math.min(LAENGSTES, letztes.bis - letztes.von + 1) : ANFANG;
  const grenze = (teile.find((s) => s.von > von)?.von ?? verse + 1) - 1;
  return { von, bis: Math.min(von + laenge - 1, grenze, verse) };
}

/**
 * Die beiden Suren daneben, hinter 114 kommt 1. Zuerst die in der Richtung, in der dieses Kind bisher gegangen ist; ohne Richtung die
 * kürzere. Schon ganz eingetragene werden übersprungen. `verlauf`: Nummern, die jüngste zuerst.
 */
export function nachbarsuren(
  sure: number,
  verlauf: readonly number[],
  suren: readonly { nr: number; verse: number }[],
  ganz: ReadonlySet<number>,
): number[] {
  const n = suren.length;
  const platz = suren.findIndex((s) => s.nr === sure);
  if (platz < 0 || n < 2) return [];
  const suche = (schritt: 1 | -1) => {
    for (let i = 1; i < n; i++) {
      const s = suren[(platz + schritt * i + n * i) % n]!;
      if (!ganz.has(s.nr)) return s;
    }
    return null;
  };
  const [vor, zurueck] = [suche(1), suche(-1)];
  if (!vor || !zurueck) return [];
  if (vor.nr === zurueck.nr) return [vor.nr];
  const davor = verlauf.find((nr) => nr !== sure);
  // Von der ersten zur letzten Sure ist ein Schritt zurück, kein Weg nach vorn
  const weg = davor === undefined ? null : ((sure - davor + n + n / 2) % n) - n / 2;
  const rueckwaerts = weg === null ? zurueck.verse < vor.verse : weg < 0;
  return rueckwaerts ? [zurueck.nr, vor.nr] : [vor.nr, zurueck.nr];
}

/**
 * Stand eines Kindes aus seinen Einträgen. Einträge kennen nur den Tag: Stehen mehrere am jüngsten Tag, gilt die Sure als die laufende,
 * in der noch Verse offen sind, und darin das Stück, das am weitesten reicht.
 */
export function standAus(eintraege: readonly Hifzeintrag[]): Hifzstand {
  const nachTag = [...eintraege].sort((a, b) => a.datum.localeCompare(b.datum) || a.bisVers - b.bisVers);
  const suren = new Map<number, Hifzsure & { tag: string; offen: boolean }>();
  for (const e of nachTag) {
    const alt = suren.get(e.sure);
    const stuecke = legeAuf(alt?.stuecke ?? [], { von: e.vonVers, bis: e.bisVers, bewertung: e.bewertung, datum: e.datum });
    suren.set(e.sure, { nr: e.sure, stuecke, tag: e.datum, offen: !istGanz(stuecke, e.verse) });
  }
  const liste = [...suren.values()].sort((a, b) => b.tag.localeCompare(a.tag) || Number(b.offen) - Number(a.offen));
  const l = nachTag.findLast((e) => e.sure === liste[0]?.nr);
  return {
    suren: liste.map(({ nr, stuecke }) => ({ nr, stuecke })),
    letzte: l ? { sure: l.sure, von: l.vonVers, bis: l.bisVers } : null,
  };
}
