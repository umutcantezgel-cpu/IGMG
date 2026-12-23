'use client';

import { Check } from 'lucide-react';
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { klassen } from '@/lib/klassen';
import { Leerzustand } from './Leerzustand';

/**
 * Kategorie-Filter der Veranstaltungsliste: Die Listen kommen fertig vom Server, nur die Auswahl läuft im Browser.
 * Unter „Alle“ zeigt `kinder` den nächsten Termin groß und danach das Register, für eine Kategorie `kinderGefiltert` ihr
 * eigenes Register nach Monaten. Leerzustand bei 0 Treffern; die Trefferzahl des aktiven Filters ist eine Live-Region.
 * Der neue Inhalt blendet nach einem Wechsel ein (B-04); beim ersten Laden steht er sofort da.
 */
export function VeranstaltungsFilter({
  kopf,
  kategorien,
  zaehler,
  zaehlTexte,
  texte,
  kinder,
  kinderGefiltert,
}: {
  /** Überschrift über den Knöpfen */
  kopf?: ReactNode;
  kategorien: { schluessel: string; label: string }[];
  zaehler: Record<string, number>;
  /** Trefferzahl je Filter („Alle“ und jede Kategorie), vom Server übersetzt, z. B. „5 Veranstaltungen“. */
  zaehlTexte: Record<string, string>;
  texte: { gruppe: string; alle: string; leerTitel: string; leerText: string; keineTermine: string };
  /** Unter „Alle“: nächster Termin und Register. */
  kinder: ReactNode;
  /** Register je Kategorie */
  kinderGefiltert: Record<string, ReactNode>;
}) {
  const [filter, setFilter] = useState('alle');
  const [gewechselt, setGewechselt] = useState(false);
  const alleKnopf = useRef<HTMLButtonElement | null>(null);
  const treffer = filter === 'alle' ? zaehler.alle : (zaehler[filter] ?? 0);

  function waehle(schluessel: string) {
    if (schluessel === filter) return;
    setGewechselt(true);
    setFilter(schluessel);
  }

  const chip = (schluessel: string, label: string) => {
    const an = filter === schluessel;
    return (
      <button
        key={schluessel}
        ref={schluessel === 'alle' ? alleKnopf : undefined}
        type="button"
        aria-pressed={an}
        onClick={() => waehle(schluessel)}
        className={klassen(
          'inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill border-2 border-tinte px-5 text-18 font-bold transition duration-(--dauer-rueckmeldung)',
          an ? 'bg-tinte text-weiss' : 'text-tinte hover:bg-sand',
        )}
      >
        <span>{label}</span>
        {an ? <Check aria-hidden className="size-4" /> : null}
      </button>
    );
  };

  // Ohne einen einzigen Termin gibt es nichts zurückzusetzen: Dann nur der Satz dazu.
  const leer =
    zaehler.alle === 0 ? (
      <Leerzustand titel={texte.leerTitel} text={texte.keineTermine} />
    ) : (
      <Leerzustand
        titel={texte.leerTitel}
        text={texte.leerText}
        aktion={
          <button
            type="button"
            onClick={() => {
              // Der Knopf verschwindet mit dem Wechsel: Der Fokus wandert vorher zum Chip „Alle“.
              alleKnopf.current?.focus();
              waehle('alle');
            }}
            className="inline-flex min-h-14 druck cursor-pointer items-center rounded-pill bg-tinte px-6 text-20 font-bold text-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-950"
          >
            {texte.alle}
          </button>
        }
      />
    );

  return (
    <div className="flex flex-col gap-8 md:gap-12">
      <div className="mx-auto flex w-full max-w-(--container-inhalt) flex-col gap-6 px-4 md:px-8">
        {kopf}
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
      </div>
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
          <div className="mx-auto max-w-(--container-inhalt) px-4 md:px-8">{leer}</div>
        )}
      </div>
    </div>
  );
}
