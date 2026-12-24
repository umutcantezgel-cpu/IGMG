import 'server-only';
import aufnahmen from './aufnahmen.generated.json';
import en from './buecher.en.generated.json';
import de from './buecher.generated.json';
import tr from './buecher.tr.generated.json';
import { worteVon } from './suche';
import type { Abschnitt, Aufnahme, Aufnahmen, Band, Bereich, Blattdaten, Block, Eintrag, Kapitel, Zeile } from './typen';

/** Nur für den Server: Die Bände sind groß, im Browser kommt ein Kapitel erst, wenn jemand es aufschlägt. */
const BUECHER = { de, tr, en } as unknown as Record<'de' | 'tr' | 'en', readonly Band[]>;
export type Buchsprache = keyof typeof BUECHER;

/** Alle Bände eines Bereichs; was noch niemand übersetzt hat, steht auf Deutsch da */
export function baendeFuer(bereich: Bereich, sprache: Buchsprache = 'de'): Band[] {
  return BUECHER.de
    .filter((b) => b.bereich === bereich || b.bereich === 'beide')
    .map((b) => BUECHER[sprache].find((u) => u.band === b.band) ?? (sprache === 'de' ? b : { ...b, nurDeutsch: true }));
}

export const findeBand = (bereich: Bereich, name: string, sprache: Buchsprache = 'de') =>
  baendeFuer(bereich, sprache).find((b) => b.band === name);

/**
 * Das Kapitel zu einem Anker. Führt der Anker zu einem Abschnitt, kommt nur dieser: Im Blatt steht die Antwort, nicht das ganze
 * Kapitel; die Nachbarn sind dann sein Kapitel und die übrigen Abschnitte.
 */
export function schlageAuf(band: Band, anker: string): { kapitel: Kapitel; nachbarn: { anker: string; titel: string }[] } | undefined {
  const kurz = ({ anker: a, titel }: Abschnitt) => ({ anker: a, titel });
  const i = band.kapitel.findIndex((k) => k.anker === anker || k.abschnitte.some((a) => a.anker === anker));
  const kapitel = band.kapitel[i];
  if (!kapitel) return undefined;
  if (kapitel.anker === anker)
    return { kapitel, nachbarn: [band.kapitel[i - 1], band.kapitel[i + 1]].flatMap((k) => (k ? [kurz(k)] : [])) };
  const abschnitt = kapitel.abschnitte.find((a) => a.anker === anker)!;
  return {
    kapitel: { ...abschnitt, abschnitte: [] },
    nachbarn: [kapitel, ...kapitel.abschnitte].filter((a) => a.anker !== anker).map(kurz),
  };
}

/** Ein Stück Text ohne Auszeichnung */
export const alsText = (z: Zeile): string =>
  z.map((s) => (typeof s === 'string' ? s : 'taste' in s ? s.taste : alsText('fett' in s ? s.fett : s.text))).join('');

const zeilenVon = (b: Block): Zeile[] => {
  if (b.art === 'liste') return b.punkte.flatMap((p) => [p.text, ...(p.unter ? zeilenVon(p.unter) : [])]);
  if (b.art === 'tabelle') return [...b.kopf, ...b.zeilen.flat()];
  return b.art === 'bild' ? [[b.alt]] : [b.text];
};
export const alleZeilen = (bloecke: readonly Block[]): Zeile[] => bloecke.flatMap(zeilenVon);

const bloeckeVon = (k: Kapitel) => [...k.bloecke, ...k.abschnitte.flatMap((a) => a.bloecke)];

/** Aufnahmen, die in diesen Kapiteln vorkommen; fehlt eine, zeigt die Seite dort nichts */
export function aufnahmenZu(kapitel: readonly Kapitel[]): Aufnahmen {
  const alle = aufnahmen as unknown as Record<string, Aufnahme | undefined>;
  return Object.fromEntries(
    kapitel.flatMap(bloeckeVon).flatMap((b) => (b.art === 'bild' && alle[b.bild] ? [[b.bild, alle[b.bild]!]] : [])),
  );
}

/** Jede Adresse der App, die im Text steht: als Taste `/verwaltung/…` oder als Link */
export function adressenIn(bloecke: readonly Block[]): string[] {
  const aus = new Set<string>();
  const gehe = (z: Zeile) => {
    for (const s of z) {
      if (typeof s === 'string') continue;
      if ('taste' in s) {
        if (s.taste.startsWith('/')) aus.add(s.taste);
      } else if ('fett' in s) gehe(s.fett);
      else {
        if (s.ziel.startsWith('/')) aus.add(s.ziel);
        gehe(s.text);
      }
    }
  };
  alleZeilen(bloecke).forEach(gehe);
  return [...aus];
}
export const adressenVon = (kapitel: readonly Kapitel[]) => adressenIn(kapitel.flatMap(bloeckeVon));

/** Wörter eines Bands: Daran bemisst sich, wie dick er im Regal liegt */
export const umfang = (band: Band) => alleZeilen(band.kapitel.flatMap(bloeckeVon)).reduce((n, z) => n + alsText(z).split(/\s+/).length, 0);

/** Verzeichnis zum Suchen: je Kapitel und je Abschnitt eine Zeile */
export function verzeichnis(baende: readonly Band[]): Eintrag[] {
  const fettes = (z: Zeile): string =>
    z.map((s) => (typeof s === 'string' ? '' : 'taste' in s ? s.taste : alsText('fett' in s ? s.fett : s.text))).join(' ');
  const zeile = (band: Band, a: Abschnitt, kapitel?: string): Eintrag => {
    const text = alleZeilen(a.bloecke);
    const fett = new Set(
      worteVon(text.map(fettes).join(' ') + ' ' + (alsText([text.map(alsText).join(' ')]).match(/„[^“]+“|“[^”]+”/g) ?? []).join(' ')),
    );
    const worte = new Set(worteVon(text.map(alsText).join(' ')).filter((w) => w.length > 2 && !fett.has(w)));
    return {
      band: band.band,
      bandtitel: band.titel,
      anker: a.anker,
      titel: a.titel,
      ...(kapitel ? { kapitel } : {}),
      fett: [...fett].join(' '),
      worte: [...worte].join(' '),
    };
  };
  return baende.flatMap((b) => b.kapitel.flatMap((k) => [zeile(b, k), ...k.abschnitte.map((a) => zeile(b, a, k.titel))]));
}

/** Kurzangabe zum Band für das Blatt */
export const kurzband = ({ band, titel, entwurf, nurDeutsch }: Band): Blattdaten['band'] => ({
  band,
  titel,
  ...(entwurf ? { entwurf } : {}),
  ...(nurDeutsch ? { nurDeutsch } : {}),
});

/** Titel zu „band#anker“, für die Kapitel, auf die eine Seite zeigt (`orte.ts`) */
export function kapitelnamen(baende: readonly Band[], stellen: readonly string[]): Record<string, { titel: string; bandtitel: string }> {
  return Object.fromEntries(
    [...new Set(stellen)].flatMap((s) => {
      const [name, anker] = s.split('#');
      const band = baende.find((b) => b.band === name);
      const abschnitt = band?.kapitel.flatMap((k) => [k, ...k.abschnitte]).find((k) => k.anker === anker);
      return band && abschnitt ? [[s, { titel: abschnitt.titel, bandtitel: band.titel }]] : [];
    }),
  );
}
