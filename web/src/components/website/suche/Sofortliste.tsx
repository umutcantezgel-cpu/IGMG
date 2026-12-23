'use client';

import { ArrowRight, BookOpen, CalendarDays, FileText, Newspaper } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { gleite } from '@/lib/gestaltung/gleiten';
import { klassen } from '@/lib/klassen';
import { sofortTreffer, type SofortArt, type SofortEintrag } from '@/lib/suche/sofort';

const ZEICHEN = { seite: FileText, termin: CalendarDays, nachricht: Newspaper, wissen: BookOpen } satisfies Partial<
  Record<SofortArt, typeof FileText>
>;

/** Ein Abruf je Verzeichnis und Besuch; schlägt er fehl, bleibt das Feld ein gewöhnliches Suchfeld */
const geladen = new Map<string, Promise<SofortEintrag[]>>();
function lade(quelle: string): Promise<SofortEintrag[]> {
  let v = geladen.get(quelle);
  if (!v) {
    v = fetch(quelle).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
    v.catch(() => geladen.delete(quelle));
    geladen.set(quelle, v);
  }
  return v;
}

/** Sichtbare Verweise der Liste, in ihrer Reihenfolge */
const ziele = (flaeche: HTMLElement | null) =>
  [...(flaeche?.querySelectorAll<HTMLElement>('a[href]') ?? [])].filter((a) => a.getClientRects().length);

/**
 * Vorschläge zum Suchfeld `feld` (Sofortsuche, ADR 0055): Beim Tippen gleiten die Zeilen an ihren Platz, statt neu zu erscheinen.
 * Pfeil ab geht vom Feld in die Liste, Pfeil auf zurück; Eingabe im Feld sucht wie bisher im ganzen Text. Ohne JavaScript und
 * ohne Verzeichnis steht nur `children` da. Das Formular des Felds heißt `<feld>-formular`. `fenster`: Kennung des Suchfensters im Kopf (Strg oder ⌘ K öffnet es).
 */
export function Sofortliste({
  feld,
  fenster,
  quelle,
  texte,
  children,
}: {
  feld: string;
  fenster?: string;
  quelle: string;
  /** `alle`: Beschriftung des Knopfs zu den Treffern im ganzen Text; ohne ihn (Suchseite) steht dort schon einer */
  texte: { liste: string; anzahl: string; keine: string; alle?: string };
  children?: ReactNode;
}) {
  const flaeche = useRef<HTMLDivElement>(null);
  const [{ begriff, treffer }, setStand] = useState<{ begriff: string; treffer: SofortEintrag[] }>({ begriff: '', treffer: [] });

  const zeige = useCallback(
    async (wert: string) => {
      const verzeichnis = await lade(quelle).catch(() => null);
      const eingabe = document.getElementById(feld);
      // Schon weitergetippt: Nur der letzte Stand zählt
      if (!verzeichnis || !(eingabe instanceof HTMLInputElement) || eingabe.value !== wert) return;
      const treffer = sofortTreffer(verzeichnis, wert);
      gleite(flaeche.current, () => flushSync(() => setStand({ begriff: wert.trim(), treffer })), 320);
    },
    [feld, quelle],
  );

  useEffect(() => {
    const eingabe = document.getElementById(feld);
    if (!(eingabe instanceof HTMLInputElement)) return;
    const tippen = () => void zeige(eingabe.value);
    const vorladen = () => void lade(quelle).catch(() => {});
    const taste = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'ArrowDown') return;
      const erste = ziele(flaeche.current)[0];
      if (!erste) return;
      e.preventDefault();
      erste.focus();
    };
    eingabe.addEventListener('input', tippen);
    eingabe.addEventListener('focus', vorladen);
    eingabe.addEventListener('keydown', taste);
    return () => {
      eingabe.removeEventListener('input', tippen);
      eingabe.removeEventListener('focus', vorladen);
      eingabe.removeEventListener('keydown', taste);
    };
  }, [feld, quelle, zeige]);

  useEffect(() => {
    const f = fenster ? document.getElementById(fenster) : null;
    if (!f) return;
    // React setzt `autofocus` nur beim ersten Laden vom Server; das Fenster holt sich damit beim Öffnen den Fokus ins Feld
    document.getElementById(feld)?.setAttribute('autofocus', '');
    const kuerzel = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      f.togglePopover();
    };
    window.addEventListener('keydown', kuerzel);
    return () => window.removeEventListener('keydown', kuerzel);
  }, [feld, fenster]);

  const blaettern = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const liste = ziele(flaeche.current);
    const stelle = liste.indexOf(document.activeElement as HTMLElement);
    if (stelle < 0) return;
    e.preventDefault();
    const naechstes = e.key === 'ArrowDown' ? liste[stelle + 1] : (liste[stelle - 1] ?? document.getElementById(feld));
    naechstes?.focus();
  };
  const schliessen = () => {
    if (fenster) document.getElementById(fenster)?.hidePopover();
  };
  const sucht = begriff.length > 0;
  // Ein einziger Vorschlag bekommt die ganze Breite
  const gross = treffer.length === 1;

  return (
    <div ref={flaeche} onKeyDown={blaettern} className="sofort">
      <p role="status" className="sr-only">
        {sucht ? texte.anzahl.replace('{n}', String(treffer.length)) : ''}
      </p>
      <div hidden={sucht} onClick={(e) => e.target instanceof Element && e.target.closest('a') && schliessen()}>
        {children}
      </div>
      {treffer.length ? (
        <ul aria-label={texte.liste} className={klassen('grid gap-x-12', !gross && 'lg:grid-cols-2')}>
          {treffer.map((e) => {
            const Zeichen = e.art === 'sure' ? null : ZEICHEN[e.art];
            return (
              <li key={e.href} data-gleitet={e.href} className="border-t-2 border-weiss/30">
                <Link
                  href={e.href}
                  prefetch={false}
                  onClick={schliessen}
                  className={klassen(
                    'group flex min-h-20 items-center gap-4 py-3 text-weiss no-underline outline-weiss hover:text-weiss',
                    gross ? 'md:min-h-44 md:gap-8' : 'lg:min-h-24',
                  )}
                >
                  <span
                    aria-hidden
                    className={klassen(
                      'grid size-14 shrink-0 place-items-center font-display text-20 leading-none font-bold sternform',
                      e.art === 'sure' ? 'bg-gold text-tinte' : 'bg-weiss/15 text-weiss',
                      gross && 'md:size-24 md:text-30',
                    )}
                  >
                    {Zeichen ? <Zeichen className="size-6" /> : e.nr}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span
                      className={klassen(
                        'font-display text-24 leading-tight font-bold wrap-break-word decoration-2 underline-offset-4 group-hover:underline',
                        gross ? 'md:text-48' : 'lg:text-30',
                      )}
                    >
                      {e.titel}
                    </span>
                    <span className="line-clamp-1 text-18 text-weiss/85">{e.text}</span>
                  </span>
                  {e.ar ? (
                    <span
                      lang="ar"
                      dir="rtl"
                      className={klassen('shrink-0 font-kufi text-30 leading-tight font-semibold text-gold', gross && 'md:text-anzeige-64')}
                    >
                      {e.ar}
                    </span>
                  ) : (
                    <ArrowRight aria-hidden className="size-6 shrink-0" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : sucht && begriff.length > 1 ? (
        <p className="py-6 text-24 font-bold text-balance">{texte.keine}</p>
      ) : null}
      {texte.alle && begriff.length > 1 ? (
        <button
          type="submit"
          form={`${feld}-formular`}
          data-gleitet="alle"
          className="mt-4 inline-flex min-h-12 druck cursor-pointer items-center gap-3 rounded-pill border-2 border-weiss/60 px-6 text-18 font-bold text-weiss outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-zypresse"
        >
          {texte.alle.replace('{begriff}', begriff)}
        </button>
      ) : null}
    </div>
  );
}
