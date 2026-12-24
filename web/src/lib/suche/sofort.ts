import { nenntSure, sucheNormal, versStelle } from '@/lib/quran/suche';

/**
 * Sofortsuche (ADR 0055, Muster 6): Vorschläge beim Tippen aus einem kleinen Verzeichnis je Sprache, das beim Bau entsteht
 * (`verzeichnis.ts`, ausgeliefert von `app/suchindex/[datei]/route.ts`). Es kennt nur Titel und kurze Beschreibungen; die Suche im ganzen Text bleibt auf /suche.
 * Reine Funktionen, vom Server (Verzeichnis) und vom Browser (Treffer) genutzt, ohne Datenbank und ohne zod.
 */
export type SofortArt = 'seite' | 'sure' | 'termin' | 'nachricht' | 'wissen';

export type SofortEintrag = {
  art: SofortArt;
  titel: string;
  /** Zeile unter dem Titel */
  text: string;
  href: string;
  /** Vergleichsformen des Titels (`sucheNormal`) */
  formen: string[];
  /** Name in einer anderen Sprache als der Seite (türkischer Name einer Sure): zählt wie ein Stichwort, nicht wie der Titel */
  fremd?: string;
  /** Weitere Wörter: Beschreibung und Stichworte, vereinfacht */
  worte: string[];
  nr?: number;
  /** Zahl der Verse einer Sure */
  verse?: number;
  /** Arabischer Name der Sure aus den Daten */
  ar?: string;
};

export const SOFORT_MAX = 6;

const woerter = (text: string) => [
  ...new Set(
    text
      .split(/[^\p{L}\p{N}]+/u)
      .map(sucheNormal)
      .filter((w) => w.length > 2),
  ),
];

type Roh = Omit<SofortEintrag, 'formen' | 'worte'> & {
  /** Andere Schreibweise des Titels (Umschrift der Quelle) */
  auch?: string;
  stichworte?: string;
};

/** Eintrag des Verzeichnisses: Vergleichsformen einmal beim Bau rechnen, nicht bei jedem Tastendruck */
export function sofortEintrag<R extends Roh>({ auch, stichworte = '', fremd, ...e }: R) {
  const formen = [...new Set([e.titel, auch ?? '', e.ar ?? ''].map(sucheNormal).filter(Boolean))];
  const name = sucheNormal(fremd ?? '');
  return { ...e, formen, ...(name && !formen.includes(name) ? { fremd: name } : {}), worte: woerter(`${e.titel} ${e.text} ${stichworte}`) };
}

/** Alle Namen eines Eintrags, auch der in einer anderen Sprache */
const namen = (e: SofortEintrag) => (e.fremd ? [...e.formen, e.fremd] : e.formen);

/**
 * Wörter, die nur die Frage bilden („wann ist …“, „… suresi“, „… ne zaman“, „how much is …“). Sie zählen nicht mit, solange daneben
 * ein anderes Wort steht: „yasin suresi“ sucht Yasin, „Sure“ allein bleibt „Sure“. Alle drei Sprachen in einem Topf, wer hier
 * sucht, mischt sie auch.
 */
const FUELLWOERTER = new Set(
  (
    'sure suresi sura surah lesen oku okumak dinle ' +
    'wann wo was wie wer ist sind gibt es der die das den dem ein eine einen für im in am an zu zum zur von vom und mit ich mein bei viel ' +
    'ne nerede nasıl nedir kaç kaçta zaman kadar var mı mu ve ile için bir bu olur vakti ' +
    'when where what how is are do does the of for to at on and my much there read'
  )
    .split(' ')
    .map(sucheNormal),
);

/** Der Begriff ohne Füllwörter; null, wenn nichts wegfällt oder nichts übrig bliebe. `anfang`: auch ein halb getipptes am Ende */
export function ohneFuellwoerter(begriff: string, anfang = false): string | null {
  const alle = begriff.split(/\s+/).filter((w) => sucheNormal(w));
  const rest = alle.filter((w, i) => {
    const n = sucheNormal(w);
    if (FUELLWOERTER.has(n)) return false;
    return !(anfang && i > 0 && i === alle.length - 1 && [...FUELLWOERTER].some((f) => f.startsWith(n)));
  });
  return rest.length && rest.length < alle.length ? rest.join(' ') : null;
}

/**
 * 0 genau der Titel, 1 Titel beginnt so, 2 ein Wort beginnt so (auch Stichworte), 3 Titel enthält es, 4 jedes Wort passt. Der Name in
 * einer anderen Sprache steht auf Stufe 2: „cuma“ führt auf der deutschen Seite zuerst zu den Gebetszeiten, danach zur Sure 62.
 */
function rang(e: SofortEintrag, q: string, teile: readonly string[]): number | null {
  if (e.nr !== undefined && String(e.nr) === q) return 0;
  if (e.formen.includes(q)) return 0;
  if (e.formen.some((f) => f.startsWith(q))) return 1;
  if (e.fremd?.startsWith(q) || (q.length > 2 && e.worte.some((w) => w.startsWith(q)))) return 2;
  if (q.length > 2 && namen(e).some((f) => f.includes(q))) return 3;
  return teile.length > 1 && teile.every((t) => e.worte.some((w) => w.startsWith(t)) || namen(e).some((f) => f.includes(t))) ? 4 : null;
}

/**
 * Beginnt `wort` mit `q`, wenn man eine Abweichung zulässt: zwei Buchstaben vertauscht, einer fehlt, ist zu viel oder falsch? Der
 * erste Buchstabe muss stimmen. Verglichen wird der Anfang, damit der Treffer schon beim Tippen steht.
 */
function fastSo(wort: string, q: string): boolean {
  let i = 0;
  while (i < q.length && wort[i] === q[i]) i++;
  if (i === 0) return false;
  return (
    wort.slice(i + 1).startsWith(q.slice(i)) ||
    wort.slice(i).startsWith(q.slice(i + 1)) ||
    (wort.length > i && wort.slice(i + 1).startsWith(q.slice(i + 1))) ||
    (wort[i] === q[i + 1] && wort[i + 1] === q[i] && wort.slice(i + 2).startsWith(q.slice(i + 2)))
  );
}

/**
 * Nachsichtiger Vergleich, nur wenn es sonst keinen Treffer gibt (Welle 21); jedes Wort muss passen. Zuerst mit höchstens einer
 * Abweichung je Wort ab fünf Zeichen, danach (`anfang`) auch, wenn das Getippte mit einem bekannten Wort von mindestens vier Zeichen
 * beginnt: „Parkmöglichkeit“, „cenazesi“.
 */
const nachsichtig = (e: SofortEintrag, woerter: readonly string[], anfang: boolean) =>
  woerter.every((q) =>
    [...namen(e), ...e.worte].some((w) => w.startsWith(q) || (q.length > 4 && fastSo(w, q)) || (anfang && w.length > 3 && q.startsWith(w))),
  );

/** „2:255“ oder „Yasin 12“: die Sure mit Sprung zum Vers; gibt es ihn nicht, null */
function versTreffer<E extends SofortEintrag>(verzeichnis: readonly E[], begriff: string): E | null {
  const s = versStelle(begriff);
  if (!s) return null;
  const e = verzeichnis.find(
    (x) => x.art === 'sure' && (typeof s.sure === 'number' ? x.nr === s.sure : namen(x).some((f) => nenntSure(f, String(s.sure)))),
  );
  if (!e || s.vers < 1 || s.vers > (e.verse ?? 0)) return null;
  return { ...e, titel: `${e.titel} ${e.nr}:${s.vers}`, href: `${e.href}#v${s.vers}` };
}

/** Ein Begriff, vorbereitet für `rang` */
const frage = (begriff: string) => ({
  q: sucheNormal(begriff),
  teile: begriff
    .split(/\s+/)
    .map(sucheNormal)
    .filter((t) => t.length > 1),
});

/** Vorschläge zum Begriff, ab zwei Zeichen (Suren auch über eine einzelne Ziffer), höchstens `SOFORT_MAX` */
export function sofortTreffer<E extends SofortEintrag>(verzeichnis: readonly E[], begriff: string): E[] {
  const vers = versTreffer(verzeichnis, begriff);
  if (vers) return [vers];
  const suche = (...begriffe: (string | null)[]) => {
    const fragen = begriffe.flatMap((b) => (b === null ? [] : [frage(b)])).filter((f) => f.q.length > 1 || /^\d$/.test(f.q));
    return verzeichnis
      .flatMap((e) => {
        const r = fragen.map((f) => rang(e, f.q, f.teile)).filter((x) => x !== null);
        return r.length ? [{ e, r: Math.min(...r) }] : [];
      })
      .sort((a, b) => a.r - b.r)
      .slice(0, SOFORT_MAX)
      .map((x) => x.e);
  };
  const kern = ohneFuellwoerter(begriff);
  const treffer = suche(begriff, kern);
  if (treffer.length) return treffer;
  // Beim Tippen von „yasin suresi“ bleibt Yasin auch bei „yasin su“ stehen
  const halb = suche(ohneFuellwoerter(begriff, true));
  if (halb.length) return halb;
  const woerter = (kern ?? begriff).split(/\s+/).map(sucheNormal).filter(Boolean);
  if (!woerter.some((w) => w.length > 4)) return [];
  const fast = verzeichnis.filter((e) => nachsichtig(e, woerter, false));
  return (fast.length ? fast : verzeichnis.filter((e) => nachsichtig(e, woerter, true))).slice(0, SOFORT_MAX);
}
