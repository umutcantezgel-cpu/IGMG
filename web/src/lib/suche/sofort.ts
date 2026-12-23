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
  /** Andere Schreibweisen des Titels (Umschrift der Quelle) */
  auch?: string;
  stichworte?: string;
};

/** Eintrag des Verzeichnisses: Vergleichsformen einmal beim Bau rechnen, nicht bei jedem Tastendruck */
export function sofortEintrag<R extends Roh>({ auch, stichworte = '', ...e }: R) {
  const formen = [...new Set([e.titel, auch ?? '', e.ar ?? ''].map(sucheNormal).filter(Boolean))];
  return { ...e, formen, worte: woerter(`${e.titel} ${e.text} ${stichworte}`) };
}

/** 0 genau der Titel, 1 Titel beginnt so, 2 ein Wort beginnt so (auch Stichworte), 3 Titel enthält es, 4 jedes Wort passt */
function rang(e: SofortEintrag, q: string, teile: readonly string[]): number | null {
  if (e.nr !== undefined && String(e.nr) === q) return 0;
  if (e.formen.includes(q)) return 0;
  if (e.formen.some((f) => f.startsWith(q))) return 1;
  if (q.length > 2 && e.worte.some((w) => w.startsWith(q))) return 2;
  if (q.length > 2 && e.formen.some((f) => f.includes(q))) return 3;
  return teile.length > 1 && teile.every((t) => e.worte.some((w) => w.startsWith(t)) || e.formen.some((f) => f.includes(t))) ? 4 : null;
}

/** „2:255“ oder „Yasin 12“: die Sure mit Sprung zum Vers; gibt es ihn nicht, null */
function versTreffer<E extends SofortEintrag>(verzeichnis: readonly E[], begriff: string): E | null {
  const s = versStelle(begriff);
  if (!s) return null;
  const e = verzeichnis.find(
    (x) => x.art === 'sure' && (typeof s.sure === 'number' ? x.nr === s.sure : x.formen.some((f) => nenntSure(f, String(s.sure)))),
  );
  if (!e || s.vers < 1 || s.vers > (e.verse ?? 0)) return null;
  return { ...e, titel: `${e.titel} ${e.nr}:${s.vers}`, href: `${e.href}#v${s.vers}` };
}

/** Vorschläge zum Begriff, ab zwei Zeichen (Suren auch über eine einzelne Ziffer), höchstens `SOFORT_MAX` */
export function sofortTreffer<E extends SofortEintrag>(verzeichnis: readonly E[], begriff: string): E[] {
  const q = sucheNormal(begriff);
  if (q.length < 2 && !/^\d$/.test(q)) return [];
  const vers = versTreffer(verzeichnis, begriff);
  if (vers) return [vers];
  const teile = begriff
    .split(/\s+/)
    .map(sucheNormal)
    .filter((t) => t.length > 1);
  return verzeichnis
    .flatMap((e) => {
      const r = rang(e, q, teile);
      return r === null ? [] : [{ e, r }];
    })
    .sort((a, b) => a.r - b.r)
    .slice(0, SOFORT_MAX)
    .map((x) => x.e);
}
