import 'server-only';
import { bereicheFuer } from '@/components/mein-bereich/eintraege';
import { bereichLage } from '@/components/mein-bereich/lage';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale, Pfad } from '@/i18n/routing';
import { musterIn, routingZielFuer } from '@/lib/cms/ziele';
import { istLernAppZiel, lernAdresse, oberflaecheVon } from '@/lib/lernapp/adressen';
import type { Konto } from '@/lib/rechte/gemeinde';
import { ladeSchalter } from '@/server/queries/verwaltung/uebersicht';
import { aufnahmenZu, baendeFuer, schlageAuf } from './buecher';
import { ORTE_MEIN_BEREICH, type Orte } from './orte';
import type { Aufnahmen, Band, Blattdaten, Kapitel, Wege } from './typen';
import { oeffnetVerwaltung } from './zugang';

/** Mehr Verweise wären im Blatt eine zweite Seite */
const HOECHSTENS_WEITERE = 4;

/** Rollen eines Kontos, wie sie im Kopf der Bände stehen. Wer selbst lernt, heißt dort „kind“, auch als Jugendlicher. */
function rollenVon(k: Konto): ReadonlySet<string> {
  if (k.istKind) return new Set(['kind']);
  return new Set([
    ...k.gemeindeRollen.map((r) => (r === 'schueler' ? 'kind' : r)),
    ...(k.leitetGruppe ? ['lehrkraft'] : []),
    ...k.verwaltungsRollen.map((r) => r.rolle.replaceAll('_', '-')),
  ]);
}

/**
 * Die Bände eines Kontos. Andere gibt es für diese Person nicht: Seite und GET-Route antworten mit 404. Wer keine der Rollen hat,
 * bekommt den Band der Lernenden, denn die Lern-App steht allen offen.
 */
export function eigeneBaende(konto: Konto, sprache: Locale): Band[] {
  const alle = baendeFuer('mein-bereich', sprache);
  const rollen = rollenVon(konto);
  const eigene = alle.filter((b) => b.fuer.some((r) => rollen.has(r)));
  return eigene.length ? eigene : alle.filter((b) => b.fuer.includes('kind'));
}

/** Kapitel „band#anker“, die in diesen Bänden stehen */
const vorhandene = (baende: readonly Band[], stellen: readonly string[]) =>
  stellen.filter((s) => {
    const [name, anker] = s.split('#');
    const band = baende.find((b) => b.band === name);
    return band !== undefined && schlageAuf(band, anker!) !== undefined;
  });

/** Kapitel zu jeder Seite von „Mein Bereich“, für dieses Konto und mit den Adressen dieser Sprache */
export function orteVon(baende: readonly Band[], sprache: Locale): Orte {
  return Object.fromEntries(
    Object.entries(ORTE_MEIN_BEREICH).map(([pfad, stellen]) => [
      musterIn(pfad as Pfad, sprache).replace(/\[\w+\]/g, '*'),
      (vorhandene(baende, stellen)[0] ?? '') as Orte[string],
    ]),
  );
}

/** Deutsche Adresse aus dem Text oder einer Aufnahme → dieselbe Seite in dieser Sprache, samt Suche und Anker */
function adresseIn(adresse: string, sprache: Locale): string | undefined {
  const [, pfad, rest] = /^([^?#]*)(.*)$/.exec(adresse)!;
  const ziel = routingZielFuer(pfad!);
  return ziel ? pfadFuer(ziel, sprache) + rest : undefined;
}

/** Welche Adressen im Text werden zu Links, und wohin? Wie `oeffnetVerwaltung` eine Hilfe beim Lesen, kein Schutz. */
export async function wegeFuer(konto: Konto, baende: readonly Band[], sprache: Locale, adressen: readonly string[]): Promise<Wege> {
  const eintraege = bereicheFuer(konto.gemeindeRollen, konto.istKind, await bereichLage(konto));
  const bereiche = eintraege.flatMap((e) => {
    const pfad = typeof e.ziel === 'string' ? e.ziel : e.ziel?.pathname;
    return e.gebaut && pfad && pfad !== '/mein-bereich' ? [pfad as string] : [];
  });
  const schalter = await ladeSchalter();
  const verwaltung = konto.verwaltungsRollen.length ? oeffnetVerwaltung(konto.verwaltungsRollen, schalter) : () => false;
  const zu = (adresse: string): string | undefined => {
    const pfad = adresse.split(/[?#]/)[0]!;
    // Die Verwaltung gibt es nur auf Deutsch
    if (/^\/verwaltung(?:\/|$)/.test(pfad)) return verwaltung(adresse) ? adresse : undefined;
    // Die Lern-App liegt außerhalb der Sprachpfade und spricht Deutsch und Türkisch
    if (pfad === '/lern-app' || istLernAppZiel(pfad))
      return schalter.lernapp ? (oberflaecheVon(pfad) ? pfad : lernAdresse(sprache === 'tr' ? 'tr' : 'de')) : undefined;
    const band = /^\/mein-bereich\/hilfe\/([a-z-]+)$/.exec(pfad)?.[1];
    if (band && !baende.some((b) => b.band === band)) return undefined;
    if (!band && pfad.startsWith('/mein-bereich/') && !bereiche.some((b) => pfad === b || pfad.startsWith(`${b}/`))) return undefined;
    return adresseIn(adresse, sprache);
  };
  return Object.fromEntries(
    adressen.flatMap((a) => {
      const ziel = zu(a);
      return ziel ? [[a, ziel]] : [];
    }),
  );
}

/** Wie `aufnahmenZu`, die Seite zu jedem Bild in der Sprache der Oberfläche */
export function aufnahmenIn(kapitel: readonly Kapitel[], sprache: Locale): Aufnahmen {
  const alle = aufnahmenZu(kapitel);
  if (sprache === 'de') return alle;
  return Object.fromEntries(
    Object.entries(alle).map(([bild, a]) => {
      // Namen von Knöpfen sind im Bild deutsch: Auf türkischen und englischen Seiten findet „Zeig es mir“ nur, was eine Kennung hat
      const ziele = a.ziele.map((z) => (z.startsWith('role=') ? '' : z));
      return [bild, { ...a, pfad: adresseIn(a.pfad, sprache) ?? a.pfad, ziele: ziele.some(Boolean) ? ziele : [] }];
    }),
  );
}

/**
 * Was unter dem Kapitel steht. Steht es zu einer Seite, sind das die übrigen Kapitel dieser Seite, auch aus einem zweiten eigenen Band;
 * sonst seine Nachbarn im Band.
 */
export function weitereZu(baende: readonly Band[], band: Band, anker: string, nachbarn: Blattdaten['nachbarn']): Blattdaten['nachbarn'] {
  const hier = `${band.band}#${anker}`;
  const reihen = Object.values(ORTE_MEIN_BEREICH).map((stellen) => vorhandene(baende, stellen));
  const zurSeite = [...new Set(reihen.filter((s) => s[0] === hier).flat())].filter((s) => s !== hier);
  if (!zurSeite.length) return nachbarn;
  return zurSeite.slice(0, HOECHSTENS_WEITERE).map((s) => {
    const [name, a] = s.split('#') as [string, string];
    const { titel } = schlageAuf(
      baende.find((b) => b.band === name)!,
      a,
    )!.kapitel;
    return { anker: a, titel, ...(name === band.band ? {} : { band: name }) };
  });
}
