'use client';

import { Check } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Zustandsgrafik } from '@/components/website/Zustandsgrafik';
import { klassen } from '@/lib/klassen';
import { KategorieMarke } from './KategorieMarke';

/** Ein Filter-Chip. `schluessel` ist der Enum-Wert (wie data-kategorie und die CSS-Regeln); Anzahl und Zähltext kommen vom Server. */
export type NachrichtenFilterChip = { schluessel: string; label: string; anzahl: number; zaehl: string };

/**
 * Kategoriefilter der Nachrichtenliste (design/News.dc.html, Blatt S06): Chips mit aria-pressed und der Kategorie-Marke
 * vor dem Namen (dieselbe Form wie auf den Karten, AUFTRAG 4). Karten anderer
 * Kategorien blendet die CSS-Regel per data-kategorie aus (globals.css). Ohne Treffer erscheint der Leerzustand
 * mit Zustandsgrafik, einem Satz und einem nächsten Schritt: „Alle“ im Filter, sonst der Weg zur Startseite (`leerSchritt`).
 * Texte und Zähler sind Props; die Liste bleibt statisch gerendert. Rechts der Chips steht die Trefferzahl des
 * aktiven Filters als Live-Region (aria-live): Sie wechselt beim Filtern und wird vorgelesen.
 * Unter „Alle“ zeigt `kinder` das Register der übrigen Beiträge, für eine Kategorie `kinderGefiltert` ihr ganzes Register
 * nach Jahren (auch die Beiträge, die oben als Aufmacher oder Kachel stehen).
 */
export function NachrichtenFilter({
  kategorien,
  texte,
  leerSchritt,
  kinder,
  kinderGefiltert,
}: {
  kategorien: NachrichtenFilterChip[];
  texte: { gruppe: string; alle: string; leerTitel: string };
  /** Nächster Schritt, wenn ohne Filter gar keine Nachricht da ist (Server-Link, K-12). */
  leerSchritt: ReactNode;
  /** Unter „Alle“: Register der übrigen Beiträge */
  kinder: ReactNode;
  /** Register je Kategorie */
  kinderGefiltert: Record<string, ReactNode>;
}) {
  const [filter, setFilter] = useState('alle');
  /** Die neue Liste blendet erst nach einem Wechsel ein (B-04); beim ersten Laden steht sie sofort da. */
  const [gewechselt, setGewechselt] = useState(false);
  const aktiv = kategorien.find((k) => k.schluessel === filter);
  const treffer = aktiv?.anzahl ?? 0;

  function waehle(schluessel: string) {
    if (schluessel === filter) return;
    setGewechselt(true);
    setFilter(schluessel);
  }

  return (
    <div className="flex flex-col gap-10 md:gap-14">
      <div className="mx-auto flex w-full max-w-(--container-inhalt) flex-wrap items-center justify-between gap-4 px-4 max-md:flex-col max-md:flex-nowrap max-md:items-stretch md:px-8">
        {/* Telefon: eine Leiste zum Wischen statt drei Reihen */}
        <div role="group" aria-label={texte.gruppe} data-art="knoepfe" className="haus-wisch flex flex-wrap gap-2">
          {kategorien.map((k) => {
            const an = filter === k.schluessel;
            return (
              <button
                key={k.schluessel}
                type="button"
                aria-pressed={an}
                onClick={() => waehle(k.schluessel)}
                className={klassen(
                  'relative inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill border-2 border-tinte px-4 text-18 font-bold transition duration-(--dauer-rueckmeldung) md:px-5',
                  an ? 'bg-tinte text-weiss' : 'text-tinte hover:bg-sand',
                )}
              >
                {k.schluessel === 'alle' ? null : <KategorieMarke kategorie={k.schluessel} className="size-4 max-md:hidden" />}
                <span>{k.label}</span>
                <span className="sr-only">{` ${k.zaehl}`}</span>
                {an ? <Check aria-hidden className="size-4" /> : null}
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className="text-18 text-tinte-2">
          {aktiv?.zaehl ?? ''}
        </p>
      </div>
      {/* key: bei jedem Wechsel ein neues Element, damit die Überblendung erneut läuft */}
      <div
        key={filter}
        data-filter={filter}
        className={gewechselt ? 'blendet-ein' : undefined}
        style={{ '--dauer': 'var(--dauer-wechsel)' } as CSSProperties}
      >
        {treffer > 0 ? (
          filter === 'alle' ? (
            kinder
          ) : (
            (kinderGefiltert[filter] ?? kinder)
          )
        ) : (
          <div className="mx-auto max-w-(--container-inhalt) px-4 md:px-8">
            <div role="status" className="flex flex-col items-start gap-5 border-y-2 border-tinte py-12 md:py-16">
              <Zustandsgrafik art="leer" />
              <p className="max-w-text font-display text-display-2 font-bold text-balance">{texte.leerTitel}</p>
              {filter === 'alle' ? (
                leerSchritt
              ) : (
                <button
                  type="button"
                  onClick={() => waehle('alle')}
                  className="inline-flex min-h-14 druck cursor-pointer items-center gap-2 rounded-pill bg-tinte px-6 text-20 font-bold text-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-950"
                >
                  {texte.alle}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
