'use client';

import '@/app/gestaltung/woche.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Filterhaken } from '@/components/website/Filterhaken';
import { gleite, ladeBewegung } from '@/lib/gestaltung/spaeter';
import { klassen } from '@/lib/klassen';

/**
 * Kategorie-Filter der Veranstaltungen: Teppich und Listen kommen fertig vom Server, nur die Auswahl läuft im Browser. Die Knöpfe stehen
 * über dem Wochenteppich und greifen in ihn hinein (`data-filter`, `gestaltung/woche.css`), darunter folgt die Liste.
 * Unter „Alle“ zeigt `kinder` den nächsten Termin groß und danach das Register, für eine Kategorie `kinderGefiltert` ihr
 * eigenes Register. Jeder Knopf hat Treffer, einen Leerzustand gibt es hier nicht; die Trefferzahl des aktiven Filters ist eine
 * Live-Region.
 * Beim Wechsel gleiten die Termine an ihren neuen Platz (`gleite`, `data-gleitet` im Register).
 */
export function VeranstaltungsFilter({
  band,
  kopf,
  kategorien,
  zaehlTexte,
  texte,
  kinder,
  kinderGefiltert,
}: {
  /** Wochenteppich; seine Felder nennen ihre Filter in `data-fuer` */
  band?: ReactNode;
  /** Überschrift der Liste */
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
          an ? 'bg-gruen-800 text-weiss' : 'bg-weiss text-tinte hover:bg-sand',
        )}
      >
        <Filterhaken an={an} />
        <span>{label}</span>
      </button>
    );
  };

  const breite = 'mx-auto w-full max-w-(--container-inhalt) px-4 md:px-8';
  return (
    <>
      <div data-filter={filter} className="woche-wahl relative z-10">
        {kategorien.length ? (
          <div className={klassen(breite, 'pb-4 md:-mt-14 md:pb-6')}>
            {/* Telefon: eine Leiste zum Wischen statt drei Reihen */}
            <div role="group" aria-label={texte.gruppe} data-art="knoepfe" className="haus-wisch flex flex-wrap gap-2">
              {chip('alle', texte.alle)}
              {kategorien.map((k) => chip(k.schluessel, k.label))}
            </div>
          </div>
        ) : null}
        {band ? <div className={klassen(breite, !kategorien.length && 'md:-mt-8')}>{band}</div> : null}
      </div>
      <div className="flex flex-col gap-8 py-abschnitt md:gap-12">
        <div className={klassen(breite, 'flex flex-col justify-between gap-x-8 gap-y-3 md:flex-row md:items-end')}>
          {kopf}
          {kategorien.length ? (
            <p aria-live="polite" className="shrink-0 text-18 text-tinte-2 md:text-20">
              {zaehlTexte[filter]}
            </p>
          ) : null}
        </div>
        <div ref={flaeche}>{kinderGefiltert[filter] ?? kinder}</div>
      </div>
    </>
  );
}
