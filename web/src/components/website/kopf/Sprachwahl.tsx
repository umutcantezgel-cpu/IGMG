'use client';
'use no memo';

import { Globe } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import NextLink from 'next/link';
import { useAussenKlick } from './useAussenKlick';

/**
 * Sprache mit fertiger Adresse derselben Seite (serverseitig über getPathname, Deutsch ohne Präfix – K-02). `code` ist
 * eine Sprache der Website (de, tr, en) oder – im Lernbereich – eine Oberflächensprache (de, tr, ar).
 */
export type SprachEintrag = { code: string; kurz: string; name: string; href: string };

/**
 * Sprachumschalter ohne Flaggen (Laufbuch D-09): Kürzel + Eigenname. Wechselt auf dieselbe Seite
 * in der anderen Sprache (T4: „Sprachwechsel bleibt auf derselben Seite“) und bleibt dort an derselben Stelle: `SeitenUebergang`
 * erkennt diese Verweise an `lang` und `hrefLang` (Welle 19).
 */
export function Sprachwahl({
  aktuell,
  sprachen,
  texte,
}: {
  aktuell: string;
  sprachen: SprachEintrag[];
  texte: { aendern: string; titel: string; titelZweit: string; weitere: string };
}) {
  const [offen, setOffen] = useState(false);
  const wurzel = useRef<HTMLDivElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const schliessen = useCallback((fokus: boolean) => {
    setOffen(false);
    if (fokus) knopf.current?.focus();
  }, []);
  useAussenKlick(wurzel, offen, schliessen);
  const kurz = sprachen.find((s) => s.code === aktuell)?.kurz ?? aktuell.toUpperCase();
  return (
    <div ref={wurzel} className="relative">
      <button
        ref={knopf}
        type="button"
        aria-expanded={offen}
        aria-controls="sprachwahl-liste"
        // Name beginnt mit dem sichtbaren Kürzel (WCAG 2.5.3, axe `label-content-name-mismatch` ab axe-core 4.14)
        aria-label={`${kurz}: ${texte.aendern}`}
        title={texte.aendern}
        onClick={() => setOffen((o) => !o)}
        className="inline-flex min-h-12 druck cursor-pointer items-center gap-1.5 rounded-pill border border-licht-text/40 px-4 text-16 font-bold text-licht-text outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1 aria-expanded:bg-licht-text aria-expanded:text-licht-1"
      >
        <Globe aria-hidden className="size-5" />
        <span>{kurz}</span>
      </button>
      <div
        id="sprachwahl-liste"
        hidden={!offen}
        className="klappfeld absolute top-full right-0 z-(--ebene-dialog) mt-4 w-75 bg-papier px-6 pt-5 pb-4 text-tinte shadow-s3"
      >
        <p className="flex flex-col pb-4 leading-snug">
          <strong className="font-display text-24 leading-tight font-bold">{texte.titel}</strong>
          <span lang={aktuell === 'en' ? 'de' : 'en'} className="text-16 text-tinte-2">
            {texte.titelZweit}
          </span>
        </p>
        <ul>
          {sprachen.map((s) => {
            const an = s.code === aktuell;
            return (
              <li key={s.code} className="border-t-2 border-tinte">
                <NextLink
                  href={s.href}
                  prefetch={false}
                  lang={s.code}
                  hrefLang={s.code}
                  aria-current={an ? 'true' : undefined}
                  onClick={(e) => {
                    // Die laufende Sprache: Man bleibt, wo man ist (außer im neuen Tab)
                    if (an && !e.ctrlKey && !e.metaKey && !e.shiftKey) e.preventDefault();
                    setOffen(false);
                  }}
                  className="group flex min-h-14 w-full items-center gap-4 text-tinte no-underline hover:text-tinte"
                >
                  <span className="w-8 text-16 font-bold text-tinte-2">{s.kurz}</span>
                  <span className="flex-1 font-display text-20 font-bold decoration-2 underline-offset-4 group-hover:underline">
                    {s.name}
                  </span>
                  {an ? <span aria-hidden className="size-5 bg-gold sternform" /> : null}
                </NextLink>
              </li>
            );
          })}
        </ul>
        <p className="border-t border-linie pt-3 text-16 text-tinte-2">{texte.weitere}</p>
      </div>
    </div>
  );
}
