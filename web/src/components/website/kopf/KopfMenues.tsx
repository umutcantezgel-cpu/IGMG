'use client';
'use no memo';

import { ChevronDown, ChevronUp } from 'lucide-react';
import { type ReactNode, useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import type { Bereich, Menue } from '../navigation';
import { menueGlasur } from './glasur';
import { useAussenKlick } from './useAussenKlick';

/**
 * Hauptnavigation am Desktop (ab 1240 px, Laufbuch D-04): Klappfelder unter dem Kopf über die ganze Breite (ADR 0055),
 * links die Glasur des Bereichs mit seinem Muster, rechts die Ziele als Register. Disclosure-Muster: Escape und Klick
 * außerhalb schließen (Fokus zurück auf den Auslöser), aktueller Bereich mit Leiste. Das Feld rollt unter dem Kopf hervor
 * (`klappblende`); beim Wechsel zum Nachbarn bleibt es stehen, nur der Inhalt kommt aus dessen Richtung (`data-wechsel`).
 */
export function KopfMenues({
  menues,
  startHref,
  startseite,
  aktiv,
  aktuell,
  label,
  aktuelleSeiteText,
  schmuck,
  vorabladen = true,
}: {
  menues: Menue[];
  startHref: string;
  startseite: string;
  aktiv: Bereich;
  aktuell: string;
  label: string;
  aktuelleSeiteText: string;
  /** Glasur je Bereich: Muster und ein Hinweis, auf dem Server gezeichnet (`Klappglasur`) */
  schmuck: Partial<Record<Bereich, ReactNode>>;
  /** false im Lernbereich: Die Website liegt dort in einem anderen Wurzel-Layout – Vorabladen brächte nur Anfragen */
  vorabladen?: boolean;
}) {
  const prefetch = vorabladen ? undefined : false;
  const [{ offen, wechsel }, setStand] = useState<{ offen: string | null; wechsel?: 'vor' | 'zurueck' }>({ offen: null });
  const wurzel = useRef<HTMLElement>(null);
  const schliessen = useCallback(
    (fokusZurueck: boolean) => {
      if (fokusZurueck && offen) document.getElementById(`menue-knopf-${offen}`)?.focus();
      setStand({ offen: null });
    },
    [offen],
  );
  useAussenKlick(wurzel, offen !== null, schliessen);
  const stelle = (schluessel: string) => menues.findIndex((m) => m.schluessel === schluessel);
  const waehle = (schluessel: string) => {
    if (offen === schluessel) setStand({ offen: null });
    else setStand({ offen: schluessel, wechsel: offen ? (stelle(schluessel) > stelle(offen) ? 'vor' : 'zurueck') : undefined });
  };

  return (
    <nav
      ref={wurzel}
      aria-label={label}
      data-wechsel={wechsel}
      // Jeder Verweis schließt, auch der Knopf in der Glasur: Sonst stünde das Feld nach „Zurück“ wieder offen
      onClick={(e) => {
        if (e.target instanceof Element && e.target.closest('a')) setStand({ offen: null });
      }}
      className="hidden min-w-0 flex-1 justify-center menu:flex"
    >
      {/* Auf schmalen Rechnern (bis 1360 px) rücken die Punkte zusammen, sonst schiebt sich der erste in den Namen */}
      <ul className="flex items-center [--punkt:0.625rem] min-[85rem]:gap-1 min-[85rem]:[--punkt:1rem]">
        <li className="relative">
          <Link
            href={startHref}
            prefetch={prefetch}
            aria-current={aktuell === 'startseite' ? 'page' : undefined}
            className={`relative inline-flex min-h-12 items-center rounded-pill px-(--punkt) text-18 font-bold whitespace-nowrap text-current no-underline transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1`}
          >
            <span>{startseite}</span>
            {aktiv === 'startseite' ? (
              <span aria-hidden className="absolute inset-x-(--punkt) bottom-1.5 h-0.75 rounded-sm bg-current" />
            ) : null}
          </Link>
        </li>
        {menues.map((m) => {
          const ist = offen === m.schluessel;
          return (
            <li key={m.schluessel}>
              <button
                id={`menue-knopf-${m.schluessel}`}
                type="button"
                aria-expanded={ist}
                aria-controls={`menue-${m.schluessel}`}
                onClick={() => waehle(m.schluessel)}
                className={`relative inline-flex min-h-12 druck cursor-pointer items-center gap-1 rounded-pill px-(--punkt) text-18 font-bold whitespace-nowrap outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1 ${ist ? 'bg-licht-text text-licht-1' : 'text-current'}`}
              >
                <span>{m.label}</span>
                {ist ? <ChevronUp aria-hidden className="size-4" /> : <ChevronDown aria-hidden className="size-4" />}
                {aktiv === m.schluessel ? (
                  <span aria-hidden className="absolute inset-x-(--punkt) bottom-1.5 h-0.75 rounded-sm bg-current" />
                ) : null}
              </button>
              <div id={`menue-${m.schluessel}`} hidden={!ist} className="klappblende absolute inset-x-0 top-full z-(--ebene-dialog)">
                <div className="klappbahn overflow-clip bg-papier text-tinte shadow-s3">
                  <div className="mx-auto grid max-w-(--container-inhalt) grid-cols-[20rem_minmax(0,1fr)] gap-x-12 px-8">
                    <div className={`relative isolate min-h-[27rem] py-8 pr-8 ${menueGlasur(m.schluessel)}`}>
                      {/* Die Glasur reicht bis zum linken Fensterrand */}
                      <div aria-hidden className="absolute inset-y-0 right-full -z-20 w-screen bg-inherit" />
                      <p className="klappinhalt font-display text-48 leading-none font-bold tracking-titel wrap-break-word hyphens-auto">
                        {m.label}
                      </p>
                      {schmuck[m.schluessel]}
                    </div>
                    <ul className={`klappinhalt grid content-start gap-x-8 py-8 ${m.punkte.length > 4 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                      {m.punkte.map((p) => {
                        const istAktuell = aktuell === p.schluessel;
                        return (
                          <li
                            key={p.schluessel}
                            // Bleibt in der letzten Reihe nur einer übrig, läuft seine Linie bis zum Rand
                            className="border-t-2 border-tinte nth-[3n+1]:nth-last-1:col-span-full"
                          >
                            <Link
                              href={p.href}
                              prefetch={prefetch}
                              aria-current={istAktuell ? 'page' : undefined}
                              className="group flex h-full min-h-20 items-start gap-3 pt-3 pb-5 text-tinte no-underline hover:text-tinte"
                            >
                              {p.logoBild ? (
                                // Attribute wie next/image, auf dem Server berechnet (Header.tsx): kein Bild-JavaScript im Browser
                                // eslint-disable-next-line @next/next/no-img-element
                                <img {...p.logoBild} alt="" className="mt-0.5 size-8 shrink-0 rounded-sm" />
                              ) : null}
                              <span className="flex min-w-0 flex-1 flex-col gap-1">
                                <span className="flex items-center gap-2.5 font-display text-20 leading-tight font-bold decoration-2 underline-offset-4 group-hover:underline xl:text-24">
                                  <span data-titelwort>{p.label}</span>
                                  {istAktuell ? (
                                    <>
                                      <span aria-hidden className="size-4 shrink-0 bg-gold sternform" />
                                      <span className="sr-only">{aktuelleSeiteText}</span>
                                    </>
                                  ) : null}
                                </span>
                                <span className="text-16 leading-snug text-tinte-2">{p.beschreibung}</span>
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
