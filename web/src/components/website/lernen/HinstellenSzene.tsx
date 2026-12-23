import '@/app/gestaltung/hinstellen.css';
import type { CSSProperties, MouseEvent, PointerEvent, ReactNode, Ref } from 'react';
import { DINGE, type Ding, type HinstellenDaten, PLAETZE, type SAETZE, type Stand, type Zielsprache } from './hinstellenTypen';

/** Satz in Stücke: Text und Ortswörter (`<a>`, `<b>`), die beim Prüfen gemeint sein können; Artikel bleiben bei ihrem Wort */
export function stuecke(satz: string): { text: string; wort?: string }[] {
  const fest = satz.replace(/\b(der|die|the) /gi, '$1\u00a0');
  return fest.split(/(<[ab]>.*?<\/[ab]>)/).flatMap((s) => {
    const m = /^<([ab])>(.*)<\/\1>$/.exec(s);
    return m ? [{ text: m[2]!, wort: m[1]! }] : s ? [{ text: s }] : [];
  });
}

/** Was die Insel dazugibt; die Vorschau vom Server hat keine Griffe */
export type Griffe = {
  feld: Ref<HTMLDivElement>;
  satz: Ref<HTMLParagraphElement>;
  sprache: (s: Zielsprache) => void;
  ding: (d: Ding, e: MouseEvent<HTMLButtonElement>) => void;
  platz: (nr: number, e: MouseEvent<HTMLButtonElement>) => void;
  zieh: Record<'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel', (e: PointerEvent<HTMLButtonElement>) => void>;
};

/**
 * Bild von „Stell es hin“: oben der Satz, darunter das Wandbord mit drei Plätzen und der Tisch, auf dem die Dinge warten. Zustandslos,
 * damit die Vorschau vom Server und die Insel genau gleich aussehen. Die Dinge liegen alle in einer Ebene und wechseln nur `--spalte`
 * und `--reihe`: So gleiten sie an ihren Platz, und der Fokus bleibt auf ihnen.
 */
export function HinstellenSzene({
  daten,
  ziel,
  satz,
  nummer,
  stand,
  hand = null,
  platz = null,
  falsch,
  fertig = false,
  griffe,
  wege,
  children,
}: {
  daten: HinstellenDaten;
  ziel: Zielsprache;
  satz: (typeof SAETZE)[number];
  /** „Satz 1 von 3“ */
  nummer: string;
  stand: Stand;
  /** Ding, das gerade angehoben ist */
  hand?: Ding | null;
  /** Platz, der vor dem Ding gewählt wurde */
  platz?: number | null;
  /** Ortswort, das noch nicht stimmt, und das Ding, um das es geht */
  falsch?: { wort: string; ding: Ding } | null;
  fertig?: boolean;
  griffe?: Griffe;
  /** Wohin es weitergeht: steht auf dem leeren Tisch, sobald alles auf dem Bord ist */
  wege?: ReactNode;
  /** Meldung auf der Tischfront */
  children: ReactNode;
}) {
  const { texte: t, woerter, bilder, sprache } = daten;
  // Übersetzt wird in die Sprache der Seite; ist das schon die des Satzes, in die andere
  const andere = ziel !== sprache ? sprache : ziel === 'de' ? 'tr' : 'de';
  const name = (d: Ding) => woerter[sprache]!.dinge[d];
  return (
    <div
      dir="ltr"
      className="hinstellen-szene"
      data-hand={hand ?? undefined}
      data-voll={DINGE.every((d) => stand[d] !== null) || undefined}
      data-fertig={fertig || undefined}
      style={{ '--lampe': stand.laterne ?? 1 } as CSSProperties}
    >
      <div className="hinstellen-kopf">
        <div className="hinstellen-zeile">
          <h3 id="hinstellen" className="hinstellen-titel">
            {t.titel}
          </h3>
          <div role="group" aria-label={t.sprachwahl} className="hinstellen-sprachen">
            {(['tr', 'de'] as const).map((s) => (
              <button key={s} type="button" aria-pressed={s === ziel} onClick={griffe && (() => griffe.sprache(s))}>
                {s === 'de' ? t.deutsch : t.tuerkisch}
              </button>
            ))}
          </div>
        </div>
        <div className="hinstellen-aufgabe">
          <p ref={griffe?.satz} tabIndex={-1} lang={ziel} className="hinstellen-satz">
            {stuecke(woerter[ziel]!.saetze[satz]).map((s) =>
              s.wort ? (
                <span key={s.wort} className="hinstellen-wort" data-gemeint={falsch?.wort === s.wort || undefined}>
                  {s.text}
                </span>
              ) : (
                s.text
              ),
            )}
          </p>
          <span className="hinstellen-nummer">{nummer}</span>
          <details className="hinstellen-uebersetzung">
            <summary>{t.uebersetzung}</summary>
            <p lang={andere}>
              {stuecke(woerter[andere]!.saetze[satz])
                .map((s) => s.text)
                .join('')}
            </p>
          </details>
        </div>
      </div>

      <div ref={griffe?.feld} className="hinstellen-feld">
        <span aria-hidden className="hinstellen-licht" />
        <span aria-hidden className="hinstellen-brett" />
        <span aria-hidden className="hinstellen-tisch" />
        {PLAETZE.map((p, nr) => {
          const dort = DINGE.find((d) => stand[d] === nr);
          return (
            <button
              key={p}
              type="button"
              className="hinstellen-platz"
              style={{ '--spalte': nr } as CSSProperties}
              data-gewaehlt={platz === nr || undefined}
              data-belegt={dort ? '' : undefined}
              aria-label={
                dort ? t.belegt.replace('{platz}', t.plaetze[p]).replace('{ding}', name(dort)) : t.leer.replace('{platz}', t.plaetze[p])
              }
              onClick={griffe && ((e) => griffe.platz(nr, e))}
            />
          );
        })}
        {DINGE.map((d, i) => (
          <button
            key={d}
            type="button"
            data-ding={d}
            data-falsch={(falsch?.ding === d && !hand) || undefined}
            aria-pressed={hand === d}
            className="hinstellen-ding"
            style={{ '--spalte': stand[d] ?? i, '--reihe': stand[d] === null ? 1 : 0, '--i': i } as CSSProperties}
            onClick={griffe && ((e) => griffe.ding(d, e))}
            {...griffe?.zieh}
          >
            <span aria-hidden className="hinstellen-bild">
              {bilder[d]}
            </span>
            <span lang={ziel} className="hinstellen-name">
              {woerter[ziel]!.dinge[d]}
            </span>
            {ziel === sprache ? null : <span className="sr-only"> ({name(d)})</span>}
          </button>
        ))}
        {wege}
      </div>

      <div className="hinstellen-front">{children}</div>
    </div>
  );
}
