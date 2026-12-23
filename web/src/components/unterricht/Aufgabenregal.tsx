import { ChevronDown } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import type { RichtungId, Sprache } from '@/lib/lernapp/kurse';

/** Leder je Kurs in Grün-Stufen: Fläche und Schrift darauf (≥ 4,5:1), auch nachts in Tagfarben. Ein Kurs behält seine Farbe, auch an der gegebenen Aufgabe. */
const LEDER: Record<RichtungId, readonly [glasur: string, schrift: string]> = {
  'tr-aus-de': ['color-salbei', 'tag-weiss'],
  'ar-aus-de': ['color-minze', 'tag-tinte'],
  'de-aus-tr': ['color-zypresse', 'tag-weiss'],
  'ar-aus-tr': ['tag-papier', 'tag-tinte'],
  'de-aus-ar': ['color-gruen-700', 'tag-weiss'],
  'tr-aus-ar': ['tag-sand', 'tag-tinte'],
};
/** Bücher sind nie gleich hoch (Anteil am Boden) */
const HOEHE = [94, 98, 91, 96, 90, 93];

export function buchStil(kurs: RichtungId): CSSProperties {
  const [glasur, schrift] = LEDER[kurs];
  return { '--glasur': `var(--${glasur})`, '--schrift': `var(--${schrift})` } as CSSProperties;
}

/** Name einer Sprache in ihr selbst („Türkçe“), aus den Sprachdaten der Laufzeit */
const eigenname = (sprache: Sprache) => {
  const name = new Intl.DisplayNames([sprache], { type: 'language' }).of(sprache) ?? sprache;
  return name.charAt(0).toLocaleUpperCase(sprache) + name.slice(1);
};

export type Regalbuch = { kurs: RichtungId; ziel: Sprache; name: string; adresse: Ziel };

/**
 * Regal zum Geben einer Aufgabe (Welle 20, E1): je Sprachkurs ein Buch auf dem Brett. Jeder Rücken ist ein Verweis (`?kurs=`,
 * auch ohne JavaScript); das gewählte Buch steht vor, sein Leseband hängt zu den Einheiten hinunter.
 */
export function Aufgabenregal({ buecher, offen, titel }: { buecher: Regalbuch[]; offen: RichtungId | null; titel: string }) {
  return (
    <nav aria-label={titel} className="aufgabenregal" data-taglicht>
      <ul>
        {buecher.map((b, i) => (
          <li key={b.kurs}>
            <Link
              href={b.adresse}
              scroll={false}
              prefetch={false}
              aria-current={b.kurs === offen ? 'true' : undefined}
              className="aufgabenbuch"
              style={{ ...buchStil(b.kurs), '--hoch': `${HOEHE[i % HOEHE.length]}%` } as CSSProperties}
            >
              <span lang={b.ziel} dir={b.ziel === 'ar' ? 'rtl' : 'ltr'} className={b.ziel === 'ar' ? 'font-arabic' : undefined}>
                {eigenname(b.ziel)}
              </span>
              <span>{b.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export type Einheitenplatte = { schluessel: string; nr: string; thema: string; lang?: string; adresse: Ziel; zuletzt: boolean };

/** Das aufgeschlagene Buch: seine Einheiten als Platten, je Stufe ein Register (nur eines offen). */
export function Einheitenplatten({
  id,
  kurs,
  name,
  stufen,
  zuletzt,
}: {
  id: string;
  kurs: RichtungId;
  name: string;
  stufen: { stufe: string; anzahl: string; offen: boolean; einheiten: Einheitenplatte[] }[];
  /** „Zuletzt aufgegeben“ */
  zuletzt: string;
}) {
  return (
    <section aria-labelledby={id} className="aufgabenbuch-offen" style={buchStil(kurs)}>
      <h3 id={id} className="buchkopf">
        {name}
      </h3>
      {stufen.map((s) => (
        <details key={s.stufe} name="aufgabe-stufe" open={s.offen}>
          <summary className="flex min-h-16 cursor-pointer items-center gap-4">
            <span className="zeit text-36 leading-none">{s.stufe}</span>
            <span className="text-tinte-2">{s.anzahl}</span>
            <ChevronDown aria-hidden className="ms-auto size-6" />
          </summary>
          <ul className="einheitenplatten">
            {s.einheiten.map((e) => (
              <li key={e.schluessel}>
                <Link href={e.adresse} prefetch={false} data-zuletzt={e.zuletzt || undefined} className="einheitenplatte">
                  <span aria-hidden className="aufgabenstern sternform">
                    {e.nr}
                  </span>
                  <span className="min-w-0">
                    {e.zuletzt ? <span className="block text-16">{zuletzt}</span> : null}
                    <span lang={e.lang} className="block leading-snug font-bold text-pretty">
                      {e.thema}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}

/** Eingeklappter Teil der Seite: Die Zeile nennt schon den Stand, der Rest liegt darunter. */
export function Klappteil({
  id,
  titel,
  stand,
  offen,
  children,
}: {
  id: string;
  titel: string;
  stand?: string;
  offen?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-titel`} className="scroll-mt-6 border-t-2 border-tinte">
      <details open={offen}>
        <summary className="flex min-h-16 cursor-pointer items-center gap-x-4 py-3">
          <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
            <h2 id={`${id}-titel`} className="text-24 font-bold text-balance">
              {titel}
            </h2>
            {stand ? <span className="text-tinte-2 tabular-nums">{stand}</span> : null}
          </span>
          <ChevronDown aria-hidden className="size-6 shrink-0" />
        </summary>
        <div className="flex flex-col gap-5 pt-1 pb-8">{children}</div>
      </details>
    </section>
  );
}
