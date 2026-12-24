import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { ruhigeZeiten, type Belegt, type RuhigerTag } from '@/lib/besuch/ruhigeZeiten';
import { TAG } from '@/lib/cache/tags';
import { uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import { tagPlus } from '@/lib/kalender/raster';
import { lokalesDatum, vorkommen } from '@/lib/termine';
import { ladeGebetszeitenAbHeute } from './gebetszeiten';
import { ladeSeiteninhalt } from './seiteninhalte';
import { ladeVeranstaltungen } from './veranstaltungen';

/** Ein Termin ohne Ende belegt zwei Stunden */
const OHNE_ENDE = 2 * 3_600_000;

/**
 * Ruhige Stunden der nächsten Wochen für die Anfrage einer Führung (`lib/besuch/ruhigeZeiten`), aus Öffnungszeiten, Gebetszeiten und
 * Veranstaltungen. Der Browser wählt daraus nach seinem heutigen Datum; die Seite bleibt statisch.
 */
export async function ladeRuhigeTage(): Promise<{ heute: string; tage: RuhigerTag[] }> {
  'use cache: remote';
  cacheLife('hours');
  cacheTag(TAG.gebetszeiten, TAG.veranstaltungen, TAG.seiteninhalt('kontakt'));
  const [{ tage, referenz }, kontakt, veranstaltungen] = await Promise.all([
    ladeGebetszeitenAbHeute(),
    ladeSeiteninhalt('kontakt'),
    ladeVeranstaltungen(),
  ]);
  const anfang = new Date(`${tage[0]!.datum}T00:00:00Z`);
  const ende = new Date(`${tagPlus(tage.at(-1)!.datum, 1)}T00:00:00Z`);
  const belegt = veranstaltungen.flatMap((v): Belegt[] => {
    const erster = new Date(v.regel ? v.ersterBeginn : v.beginn);
    const dauer = v.ende ? Date.parse(v.ende) - Date.parse(v.beginn) : OHNE_ENDE;
    const regel = { beginn: erster, ende: new Date(erster.getTime() + dauer), wiederholung: v.regel, ausnahmen: v.ausnahmen };
    return vorkommen(regel, anfang, ende).flatMap((vk) => {
      const von = lokalesDatum(vk.beginn);
      const schluss = new Date(vk.beginn.getTime() + dauer);
      const bis = lokalesDatum(schluss);
      const teile: Belegt[] = [];
      for (let datum = von; datum <= bis; datum = tagPlus(datum, 1))
        teile.push({
          datum,
          von: v.ganztaegig || datum !== von ? '00:00' : uhrzeitBerlin(vk.beginn),
          bis: v.ganztaegig || datum !== bis ? '24:00' : uhrzeitBerlin(schluss),
        });
      return teile;
    });
  });
  const oeffnung = kontakt.oeffnungszeiten.map((z) => ({ tage: z.von, start: z.start, ende: z.ende }));
  return { heute: referenz, tage: ruhigeZeiten({ tage, oeffnung, belegt }) };
}
