import type { KindKurz } from '@/server/queries/mein-bereich/kinder';

export type Terminbuendel = { schluessel: string; termin: NonNullable<KindKurz['naechster']>; kinder: KindKurz[] };

/** Nächste Termine der Kinder: Wer zur selben Zeit in derselben Gruppe ist, steht in einer Zeile; der früheste Termin zuerst. */
export function terminbuendel(
  kinder: KindKurz[],
  gruppenName: (name: NonNullable<KindKurz['naechster']>['gruppe']) => string,
): Terminbuendel[] {
  const nach = new Map<string, Terminbuendel>();
  for (const kind of kinder) {
    if (!kind.naechster) continue;
    const { datum, beginn, ende, gruppe } = kind.naechster;
    const schluessel = [datum, beginn ?? '', ende ?? '', gruppenName(gruppe)].join('|');
    const da = nach.get(schluessel);
    if (da) da.kinder.push(kind);
    else nach.set(schluessel, { schluessel, termin: kind.naechster, kinder: [kind] });
  }
  return [...nach.values()].sort((a, b) => a.schluessel.localeCompare(b.schluessel));
}
