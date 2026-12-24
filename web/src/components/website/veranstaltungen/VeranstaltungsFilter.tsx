'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Filterhaken } from '@/components/website/Filterhaken';
import { gleite, ladeBewegung } from '@/lib/gestaltung/spaeter';
import { klassen } from '@/lib/klassen';

/**
 * Kategorie-Filter der Veranstaltungsliste: Die Listen kommen fertig vom Server, nur die Auswahl läuft im Browser.
 * Unter „Alle“ zeigt `kinder` den nächsten Termin groß und danach das Register, für eine Kategorie `kinderGefiltert` ihr
 * eigenes Register. Jeder Knopf hat Treffer, einen Leerzustand gibt es hier nicht; die Trefferzahl des aktiven Filters ist eine
 * Live-Region.
 * Beim Wechsel gleiten die Termine an ihren neuen Platz (`gleite`, `data-gleitet` im Register).
 */
export function VeranstaltungsFilter({
  kopf,
  kategorien,
  zaehlTexte,
  texte,
  kinder,
  kinderGefiltert,
}: {
  /** Überschrift über den Knöpfen */
  kopf?: ReactNode;
  /** Nur Kategorien mit Treffern; leer = keine Leiste (`filterFuer`) */
  kategorien: { schluessel: string; label: string }[];
  /** Trefferzahl je Filter („Alle“ und jede Kategorie), vom Server übersetzt, z. B. „5 Veranstaltungen“. */
  zaehlTexte: Record<string, string>;
  texte: { gruppe: string; alle: string };
  /** Unter „Alle“: nächster Termin und Register. */
  kinder: ReactNode;
  /** Register je Kategorie */
  kinderGefiltert: Record<string, ReactNode>;
}) {
  const [filter, setFilter] = useState('alle');
  const flaeche = useRef<HTMLDivElement | null>(null);
  useEffect(ladeBewegung, []);

  function waehle(schluessel: string) {
    if (schluessel === filter) return;
    gleite(flaeche.current, () => flushSync(() => setFilter(schluessel)));
  }

  const chip = (schluessel: string, label: string) => {
    const an = filter === schluessel;
    return (
      <button
        key={schluessel}
        type="button"
        aria-pressed={an}
        onClick={() => waehle(schluessel)}
        className={klassen(
          'relative inline-flex min-h-12 druck cursor-pointer items-center rounded-pill border-2 border-tinte px-7 text-18 font-bold transition duration-(--dauer-rueckmeldung)',
          an ? 'bg-gruen-950 text-weiss' : 'text-tinte hover:bg-sand',
        )}
      >
        <Filterhaken an={an} />
        <span>{label}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-8 md:gap-12">
      <div className="mx-auto flex w-full max-w-(--container-inhalt) flex-col gap-6 px-4 md:px-8">
        {kopf}
        {kategorien.length ? (
          <div className="flex flex-wrap items-center justify-between gap-4 max-md:flex-col max-md:flex-nowrap max-md:items-stretch">
            {/* Telefon: eine Leiste zum Wischen statt drei Reihen */}
            <div role="group" aria-label={texte.gruppe} data-art="knoepfe" className="haus-wisch flex flex-wrap gap-2">
              {chip('alle', texte.alle)}
              {kategorien.map((k) => chip(k.schluessel, k.label))}
            </div>
            <p aria-live="polite" className="text-18 text-tinte-2">
              {zaehlTexte[filter]}
            </p>
          </div>
        ) : null}
      </div>
      <div ref={flaeche}>{kinderGefiltert[filter] ?? kinder}</div>
    </div>
  );
}
