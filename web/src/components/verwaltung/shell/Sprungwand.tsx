'use client';

import { ArrowUpRight, Search, X } from 'lucide-react';
import NextLink from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import type { ModulIcon } from './module';
import { FAMILIEN, type Familie, MODUL_SYMBOLE } from './symbole';

export type Sprung = {
  pfad: string;
  label: string;
  icon: ModulIcon;
  familie: Familie;
  /** weitere Wörter, unter denen man es sucht („Excel“, „Flyer“) */
  auch: string;
  /** Handgriff statt Bereich: steht oben in einer eigenen Reihe */
  griff?: boolean;
  zaehler?: number;
};

const GLASUR: Record<Familie, string> = {
  website: 'bg-kobalt text-weiss',
  unterricht: 'bg-tuerkis text-weiss',
  religion: 'bg-gruen-950 text-weiss',
  kommunikation: 'bg-koralle text-weiss',
  betrieb: 'bg-gold text-tinte',
};

/** Vergleichbar machen: klein, ohne Akzente, „ı“ wie „i“ (türkische Tastatur) */
const schlicht = (s: string) =>
  s.toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i').replaceAll('ß', 'ss');

/** Rang eines Treffers: 0 Wortanfang im Namen, 1 im Namen, 2 in den weiteren Wörtern; -1 kein Treffer. */
export function rang(s: Pick<Sprung, 'label' | 'auch'>, suche: string): number {
  const woerter = schlicht(suche).split(/\s+/).filter(Boolean);
  const name = schlicht(s.label);
  const alles = `${name} ${schlicht(s.auch)}`;
  if (!woerter.every((w) => alles.includes(w))) return -1;
  if (woerter.every((w) => name.split(/[\s&-]+/).some((n) => n.startsWith(w)))) return 0;
  return woerter.every((w) => name.includes(w)) ? 1 : 2;
}

/**
 * Sprungwand der Verwaltung (Strg+K): alle Bereiche und Handgriffe als Fliesenwand, nach Familien gefärbt wie die Symbole
 * der Seitenleiste. Tippen filtert, Enter öffnet den ersten Treffer, die Pfeiltasten gehen von Fliese zu Fliese.
 * Zeigt nur, was die Rolle darf (die Liste kommt fertig vom Layout).
 */
export function Sprungwand({
  spruenge,
  texte,
}: {
  spruenge: Sprung[];
  texte: {
    oeffnen: string;
    kurz: string;
    titel: string;
    suche: string;
    schliessen: string;
    griffe: string;
    leer: string;
    treffer: string;
    familie: Record<Familie, string>;
  };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const feld = useRef<HTMLInputElement>(null);
  const [suche, setSuche] = useState('');
  const oeffnen = useCallback(() => {
    if (dialog.current?.open) return;
    setSuche('');
    dialog.current?.showModal();
    feld.current?.focus();
  }, []);
  const schliessen = () => dialog.current?.close();
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      if (dialog.current?.open) dialog.current.close();
      else oeffnen();
    };
    document.addEventListener('keydown', taste);
    return () => document.removeEventListener('keydown', taste);
  }, [oeffnen]);

  const sucht = suche.trim() !== '';
  const treffer = sucht
    ? spruenge
        .map((s) => ({ s, r: rang(s, suche) }))
        .filter((x) => x.r >= 0)
        .sort((a, b) => a.r - b.r)
        .map((x) => x.s)
    : [];
  const reihen = sucht
    ? [{ schluessel: 'treffer', titel: texte.treffer, liste: treffer }]
    : [
        { schluessel: 'griffe', titel: texte.griffe, liste: spruenge.filter((s) => s.griff) },
        ...FAMILIEN.map((f) => ({ schluessel: f, titel: texte.familie[f], liste: spruenge.filter((s) => !s.griff && s.familie === f) })),
      ].filter((r) => r.liste.length > 0);

  /** Pfeiltasten: von Fliese zu Fliese; hoch/runter springt zur nächstgelegenen in der Nachbarreihe */
  const gehe = (e: React.KeyboardEvent<HTMLElement>) => {
    const richtung = { ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] }[e.key];
    if (!richtung) return;
    const imFeld = document.activeElement === feld.current;
    if (imFeld && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const alle = [...(dialog.current?.querySelectorAll<HTMLElement>('[data-sprung]') ?? [])];
    if (imFeld) return alle[0]?.focus();
    const i = alle.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    if (richtung[0]) return alle[i + richtung[0]]?.focus();
    const hier = alle[i].getBoundingClientRect();
    const mitte = hier.left + hier.width / 2;
    const ziel = alle
      .map((el) => ({ el, k: el.getBoundingClientRect() }))
      .filter(({ k }) => (richtung[1] > 0 ? k.top > hier.top + 4 : k.top < hier.top - 4))
      .sort(
        (a, b) =>
          Math.abs(a.k.top - hier.top) - Math.abs(b.k.top - hier.top) ||
          Math.abs(a.k.left + a.k.width / 2 - mitte) - Math.abs(b.k.left + b.k.width / 2 - mitte),
      )[0];
    if (ziel) ziel.el.focus();
    else if (richtung[1] < 0) feld.current?.focus();
  };

  return (
    <>
      <button
        type="button"
        onClick={oeffnen}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        className="inline-flex min-h-12 druck cursor-pointer items-center gap-3 rounded-pill border border-licht-text/40 bg-licht-1 px-3 font-bold text-licht-text outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1 verwaltung:pr-2 verwaltung:pl-4"
      >
        <Search aria-hidden className="size-5" />
        <span className="max-verwaltung:sr-only">{texte.oeffnen}</span>
        <kbd aria-hidden className="rounded-pill border border-current px-2 font-text text-16 font-normal opacity-80 max-verwaltung:hidden">
          {texte.kurz}
        </kbd>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="sprungwand-titel"
        onKeyDown={gehe}
        onClick={(e) => e.target === dialog.current && schliessen()}
        className="sprungwand m-0 mx-auto mt-[6vh] max-h-[88vh] w-[calc(100%-1.5rem)] max-w-260 overflow-hidden rounded-lg bg-papier p-0 text-tinte backdrop:bg-tinte/70 open:flex open:flex-col max-md:mt-3 max-md:max-h-[calc(100dvh-1.5rem)]"
      >
        <form
          className="flex items-center gap-3 border-b-2 border-tinte px-4 py-3 md:px-6 md:py-4"
          onSubmit={(e) => {
            e.preventDefault();
            dialog.current?.querySelector<HTMLElement>('[data-sprung]')?.click();
          }}
        >
          <h2 id="sprungwand-titel" className="sr-only">
            {texte.titel}
          </h2>
          <Search aria-hidden className="size-7 shrink-0 text-tuerkis" />
          <input
            ref={feld}
            type="search"
            value={suche}
            onChange={(e) => setSuche(e.target.value)}
            aria-label={texte.titel}
            placeholder={texte.suche}
            autoComplete="off"
            spellCheck={false}
            className="min-h-14 min-w-0 flex-1 bg-transparent font-display text-24 font-bold outline-none placeholder:font-normal placeholder:text-tinte-3 md:text-30 [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="button"
            onClick={schliessen}
            className="inline-flex size-12 shrink-0 druck cursor-pointer items-center justify-center rounded-pill border-2 border-tinte transition duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss"
          >
            <X aria-hidden className="size-6" />
            <span className="sr-only">{texte.schliessen}</span>
          </button>
        </form>
        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain p-4 md:p-6">
          <p role="status" className={cn('text-20 text-tinte-2', (!sucht || treffer.length > 0) && 'sr-only')}>
            {sucht && treffer.length === 0 ? texte.leer : null}
          </p>
          {reihen.map((r) => (
            <section key={r.schluessel} aria-labelledby={`sprung-${r.schluessel}`} className={cn(r.liste.length === 0 && 'hidden')}>
              <h3 id={`sprung-${r.schluessel}`} className="pb-2 text-18 font-bold text-tinte-2">
                {r.titel}
              </h3>
              <ul className="grid grid-cols-2 gap-1.5 md:grid-cols-4 lg:grid-cols-5">
                {r.liste.map((s, i) => {
                  const Icon = MODUL_SYMBOLE[s.icon];
                  return (
                    <li key={s.pfad} className="sprung-fliese flex" style={{ '--i': i } as React.CSSProperties}>
                      <NextLink
                        href={s.pfad}
                        prefetch={false}
                        data-sprung
                        onClick={schliessen}
                        className={cn(
                          'group relative flex min-h-24 w-full druck flex-col justify-between gap-3 rounded-sm p-3 font-bold no-underline outline-offset-3 transition duration-(--dauer-rueckmeldung) hover:brightness-110',
                          GLASUR[s.familie],
                          sucht && i === 0 && 'outline-3 outline-gruen-950',
                        )}
                      >
                        <span className="flex items-start justify-between">
                          <Icon aria-hidden className="size-6" />
                          {s.zaehler ? (
                            <span aria-hidden className="rounded-pill bg-weiss px-2 text-16 text-tinte tabular-nums">
                              {s.zaehler}
                            </span>
                          ) : (
                            <ArrowUpRight
                              aria-hidden
                              className="size-5 opacity-0 transition-opacity duration-(--dauer-rueckmeldung) group-hover:opacity-100 group-focus-visible:opacity-100"
                            />
                          )}
                        </span>
                        <span className="text-18 leading-tight hyphens-auto">{s.label}</span>
                      </NextLink>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </dialog>
    </>
  );
}
