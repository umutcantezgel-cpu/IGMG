import { sucheNormal } from '@/lib/quran/suche';

/**
 * Sofortsuche (ADR 0055, Muster 6): Vorschläge beim Tippen aus einem kleinen Verzeichnis je Sprache, das beim Bau entsteht
 * (`app/suchindex/[datei]/route.ts`). Es kennt nur Titel und kurze Beschreibungen; die Suche im ganzen Text bleibt auf /suche.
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
export function sofortEintrag({ auch, stichworte = '', ...e }: Roh): SofortEintrag {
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

/** Vorschläge zum Begriff, ab zwei Zeichen (Suren auch über eine einzelne Ziffer), höchstens `SOFORT_MAX` */
export function sofortTreffer(verzeichnis: readonly SofortEintrag[], begriff: string): SofortEintrag[] {
  const q = sucheNormal(begriff);
  if (q.length < 2 && !/^\d$/.test(q)) return [];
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
