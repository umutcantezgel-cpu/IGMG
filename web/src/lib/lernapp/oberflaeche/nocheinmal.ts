import type { LektionsStand } from '../ereignisse/ableiten';
import type { KursSlug, Sprache } from '../kurse';
import { profilBereich, type Speicher } from '../lokal/db';
import { ladePaketKopf, ladeVerzeichnis } from '../lokal/vorrat';
import { einheitDerLektion, type LektionsVermerk, rundeVon, vermerkVon } from './kursverzeichnis';

/** Eine geschaffte Lektion zum Nochmal-Üben; ohne Titel (Paket nicht zu haben) steht ihre Nummer da */
export type GeschaffteLektion = { schluessel: string; nummer: number; titel?: string; vermerk?: LektionsVermerk };
export type NochEinmalStand = { lektionen: GeschaffteLektion[]; titelSprache: Sprache | null };

/**
 * „Noch einmal“ (Welle 23): geschaffte Lektionen eines Kurses, wenn keine Karte dran ist – zuerst die, in der am meisten
 * danebenging, bei gleichem Ergebnis die älteste. Die Seite sagt das nicht dazu: kein „schwach“, keine Prozentzahl. Rein.
 */
export const nochEinmal = (lektionen: readonly LektionsStand[], kurs: KursSlug, hoechstens = 5): string[] =>
  lektionen
    .filter((l) => l.kurs === kurs && l.lektion !== rundeVon(kurs))
    .sort((a, b) => a.besteQuote - b.besteQuote || a.zuletzt.localeCompare(b.zuletzt))
    .slice(0, hoechstens)
    .map((l) => l.lektion);

/** Dieselben Lektionen mit Titel und, im Wissenskurs, Prüfvermerk; was es im Kurs nicht mehr gibt, fällt weg. */
export async function ladeNochEinmal(sp: Speicher, profil: string, kurs: KursSlug): Promise<NochEinmalStand> {
  const wahl = nochEinmal(await sp.alle('lektionen', profilBereich(profil)), kurs);
  const v = wahl.length ? await ladeVerzeichnis(kurs).catch(() => null) : null;
  if (v?.kurs !== kurs) return { lektionen: [], titelSprache: null };
  const lektionen = await Promise.all(
    wahl.map(async (schluessel): Promise<GeschaffteLektion[]> => {
      const einheit = v.einheiten.find((e) => e.schluessel === einheitDerLektion(v, schluessel));
      if (!einheit) return [];
      const kopf = await ladePaketKopf(sp, kurs, einheit).catch(() => null);
      const l = kopf?.lektionen.find((x) => x.schluessel === schluessel);
      if (kopf && !l) return [];
      const vermerk = vermerkVon(kopf?.wissen?.[schluessel]);
      return [
        {
          schluessel,
          nummer: Number(/\.l0*(\d+)$/.exec(schluessel)?.[1] ?? 1),
          ...(l?.titel ? { titel: l.titel } : {}),
          ...(vermerk ? { vermerk } : {}),
        },
      ];
    }),
  );
  return { lektionen: lektionen.flat(), titelSprache: v.ausgangssprache ?? v.zielsprache };
}
