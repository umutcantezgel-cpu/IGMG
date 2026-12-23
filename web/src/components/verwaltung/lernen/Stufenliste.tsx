'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useOptimistic, useRef, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { useWandern } from '@/components/verwaltung/bewegung/useWandern';
import { fokussiereSichtbar } from '@/components/verwaltung/speicherleiste';
import { cn } from '@/lib/utils';
import { stufeVerschieben } from '@/server/actions/lehrplan';
import { stufenGlasur } from './planerfliesen';
import { pilleNeutral } from './stil';

export type Stufenzeile = {
  id: string;
  titel: { de: string; tr?: string };
  fortschritte: number;
  /** Formular zum Umbenennen, fertig vom Server */
  umbenennen: ReactNode;
};
type Zug = { id: string; richtung: 'hoch' | 'runter' };

function tausche(liste: Stufenzeile[], { id, richtung }: Zug): Stufenzeile[] {
  const i = liste.findIndex((s) => s.id === id);
  const j = richtung === 'hoch' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= liste.length) return liste;
  const neu = [...liste];
  [neu[i], neu[j]] = [neu[j], neu[i]];
  return neu;
}

/**
 * Die Action führt mit neuer Meldung zum Anker der Kursart zurück; dabei baut Next die Seite neu auf und zieht sie zum Anker.
 * Was die neue Liste dann braucht, steht deshalb hier und nicht im Zustand: der bewegte Knopf und die Lage der Liste im Fenster.
 */
let unterwegs: (Zug & { oben: number }) | null = null;
const knopfId = ({ id, richtung }: Zug) => `stufe-${id}-${richtung}`;
/** Der bewegte Knopf, am Rand (gesperrt) sein Gegenknopf */
function fokusKnopf(zug: Zug): HTMLElement | null {
  const el = document.getElementById(knopfId(zug)) as HTMLButtonElement | null;
  return el && !el.disabled ? el : document.getElementById(knopfId({ ...zug, richtung: zug.richtung === 'hoch' ? 'runter' : 'hoch' }));
}
function merkeWeg(zug: Zug, liste: HTMLElement | null) {
  unterwegs = { ...zug, oben: liste?.getBoundingClientRect().top ?? 0 };
}
/** Neue Seite nach dem Speichern: Fokus wieder am Knopf, Liste an derselben Stelle im Fenster wie beim Tippen */
function kehreZurueck(liste: HTMLElement, stufen: readonly Stufenzeile[]) {
  const zug = unterwegs;
  if (!zug || !stufen.some((s) => s.id === zug.id)) return;
  unterwegs = null;
  requestAnimationFrame(() => {
    window.scrollBy({ top: liste.getBoundingClientRect().top - zug.oben, behavior: 'instant' });
    fokusKnopf(zug)?.focus({ preventScroll: true });
  });
}

/**
 * Stufen einer Kursart: Die Pfeile tauschen sofort (`useOptimistic`), die Zeilen wandern an ihren neuen Platz, gespeichert wird
 * mit derselben Action wie bisher. Der Fokus bleibt am bewegten Knopf, am Rand wechselt er auf den Gegenknopf.
 */
export function Stufenliste({ stufen, bearbeiten, neu }: { stufen: Stufenzeile[]; bearbeiten: boolean; neu?: string }) {
  const t = useTranslations('verwaltung.lehrplan');
  const [sicht, zeigeTausch] = useOptimistic(stufen, tausche);
  const listeRef = useRef<HTMLOListElement>(null);
  const fokusZiel = useRef<Zug | null>(null);

  useLayoutEffect(() => {
    const zug = fokusZiel.current;
    fokusZiel.current = null;
    if (zug) fokussiereSichtbar(fokusKnopf(zug));
  }, [sicht]);
  const merke = useWandern(listeRef);
  useLayoutEffect(() => {
    if (listeRef.current) kehreZurueck(listeRef.current, stufen);
  }, [stufen]);

  const knopf = (s: Stufenzeile, richtung: Zug['richtung'], gesperrt: boolean) => (
    <form
      action={async (fd) => {
        const zug = { id: s.id, richtung };
        merke(s.id);
        fokusZiel.current = zug;
        merkeWeg(zug, listeRef.current);
        zeigeTausch(zug);
        await stufeVerschieben(fd);
      }}
    >
      <input type="hidden" name="id" value={s.id} />
      <input type="hidden" name="richtung" value={richtung} />
      <Button id={knopfId({ id: s.id, richtung })} type="submit" variant="outline" size="icon" disabled={gesperrt}>
        {richtung === 'hoch' ? <ArrowUp aria-hidden /> : <ArrowDown aria-hidden />}
        <span className="sr-only">{t(richtung, { titel: s.titel.de })}</span>
      </Button>
    </form>
  );

  return (
    <ol ref={listeRef} className="flex flex-col divide-y divide-linie">
      {sicht.map((s, i) => (
        <li
          key={s.id}
          data-wandert={s.id}
          className="zugreihe flex flex-col gap-3 bg-papier py-3 md:flex-row md:items-start md:justify-between"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden
              className={cn(
                'flex size-12 shrink-0 items-center justify-center font-bold tabular-nums sternform',
                stufenGlasur(i + 1),
                neu === s.id && 'plan-rastet',
              )}
            >
              {i + 1}
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="font-bold">
                <span className="sr-only">{t('stufeNummer', { nummer: i + 1 })} </span>
                {s.titel.de}
              </span>
              {s.titel.tr ? (
                <span lang="tr" className="text-16 text-tinte-2">
                  {s.titel.tr}
                </span>
              ) : null}
              {s.fortschritte ? (
                <span className={cn(pilleNeutral, 'mt-1 self-start')}>{t('fortschritte', { anzahl: s.fortschritte })}</span>
              ) : null}
            </span>
          </div>
          {bearbeiten ? (
            <div className="flex flex-wrap items-start gap-2 md:justify-end">
              {knopf(s, 'hoch', i === 0)}
              {knopf(s, 'runter', i === sicht.length - 1)}
              {s.umbenennen}
            </div>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
