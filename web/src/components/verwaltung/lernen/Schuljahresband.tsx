'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { StufenStern } from '@/components/website/ornament/StufenStern';
import { cn } from '@/lib/utils';

export type BandTermin = {
  id: string;
  datum: string;
  /** „Samstag, 10. Januar“ */
  lang: string;
  ausgefallen: boolean;
  /** Nummern der eingeplanten Stufen, in ihrer Reihenfolge */
  stufen: number[];
};

const monatVon = (datum: string) => datum.slice(0, 7);

function nachMonat(termine: readonly BandTermin[]) {
  const monate: { monat: string; termine: BandTermin[] }[] = [];
  for (const x of termine) {
    const letzter = monate.at(-1);
    if (letzter?.monat === monatVon(x.datum)) letzter.termine.push(x);
    else monate.push({ monat: monatVon(x.datum), termine: [x] });
  }
  return monate;
}

/**
 * Schuljahresband des Lehrplan-Planers (ADR 0055): Jeder Unterrichtstermin ist ein Stern auf einem Faden, eingeplante tragen die
 * Nummer und Glasur ihrer Stufe. Das Band klebt oben und ist zugleich Ablage: Eine Stufe lässt sich auf jeden Stern ziehen, egal wie
 * weit unten sein Kalenderblatt liegt. Antippen holt das Blatt. Bis heute ist der Faden golden.
 *
 * Es rollt quer (viele Termine, Telefon) und zeigt von selbst den Monat, dessen Blätter gerade zu sehen sind; während eines Zugs hält es
 * still, dann rollt es nur am Rand mit (`data-zugband`, `ziehen.ts`).
 */
export function Schuljahresband({
  termine,
  monate,
  heute,
  naechster,
  ablage,
  ziel,
  zieht,
  rastet,
  hole,
}: {
  termine: BandTermin[];
  /** „JJJJ-MM“ → „Januar 2027“ */
  monate: Record<string, string>;
  heute: string;
  /** Der nächste Termin, der stattfindet */
  naechster: string | null;
  /** Ablageziele für das Ziehen (nur mit Recht zum Bearbeiten) */
  ablage: boolean;
  /** Termin unter dem Zeiger */
  ziel: string | null;
  zieht: boolean;
  /** Zuletzt belegter Termin: Sein Stern rastet ein. `n` zählt mit, damit dieselbe Stelle noch einmal einrastet. */
  rastet: { terminId: string; n: number } | null;
  hole: (terminId: string) => void;
}) {
  const t = useTranslations('verwaltung.planer');
  const rolle = useRef<HTMLOListElement>(null);
  const still = useRef(zieht);
  useEffect(() => {
    still.current = zieht;
  }, [zieht]);

  // Was der Browser ins Bild holt, bleibt unter dem klebenden Band (WCAG 2.4.11)
  useEffect(() => {
    const band = rolle.current?.parentElement;
    if (!band) return;
    const html = document.documentElement;
    const vorher = html.style.scrollPaddingTop;
    html.style.scrollPaddingTop = `calc(${Math.ceil(band.getBoundingClientRect().height)}px + var(--spacing) * 4)`;
    return () => {
      html.style.scrollPaddingTop = vorher;
    };
  }, []);

  // Der Monat, dessen Blätter im oberen Drittel stehen, wird hervorgehoben und ins Band geholt (am Element, ohne neues Rendern)
  useEffect(() => {
    const band = rolle.current;
    if (!band) return;
    const zeige = (monat: string, weich: boolean) => {
      const feld = band.querySelector<HTMLElement>(`[data-bandmonat="${monat}"]`);
      if (!feld) return;
      for (const el of band.children) el.toggleAttribute('data-sichtbar', el === feld);
      if (still.current || band.scrollWidth <= band.clientWidth) return;
      const links = feld.offsetLeft - band.clientWidth * 0.12;
      const ruhig = !weich || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      band.scrollTo({ left: links, behavior: ruhig ? 'auto' : 'smooth' });
    };
    const start = band.querySelector<HTMLElement>('[data-naechster]')?.closest<HTMLElement>('[data-bandmonat]')?.dataset.bandmonat;
    if (start) zeige(start, false);
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        const da = eintraege.find((e) => e.isIntersecting);
        const monat = da?.target instanceof HTMLElement ? da.target.dataset.planmonat : undefined;
        if (monat) zeige(monat, true);
      },
      { rootMargin: '-30% 0px -65%' },
    );
    for (const el of band.closest('[data-planer]')?.querySelectorAll('[data-planmonat]') ?? []) beobachter.observe(el);
    return () => beobachter.disconnect();
  }, []);

  return (
    <nav aria-label={t('band.titel')} data-zugband className="schuljahresband" data-zieht={zieht || undefined}>
      <ol ref={rolle} className="schuljahresband-rolle">
        {nachMonat(termine).map((m) => {
          const [name = '', jahr = ''] = (monate[m.monat] ?? m.monat).split(' ');
          return (
            <li key={m.monat} data-bandmonat={m.monat} className="schuljahresband-monat" style={{ flexGrow: m.termine.length }}>
              <p aria-hidden className="schuljahresband-name">
                {name.slice(0, 3)}
                {m.monat.endsWith('-01') || m.monat === monatVon(termine[0].datum) ? ` ${jahr}` : null}
              </p>
              <ol aria-label={`${name} ${jahr}`} className="flex">
                {m.termine.map((x) => {
                  const vorbei = x.datum < heute;
                  const stand = x.ausgefallen
                    ? t('termine.ausgefallen')
                    : x.stufen.length
                      ? x.stufen.map((nr) => t('stufen.nummer', { nr })).join(', ')
                      : t(vorbei ? 'termine.vorbei' : 'band.frei');
                  const istZiel = ziel === x.id;
                  return (
                    <li key={x.id} className="schuljahresband-termin" data-vorbei={vorbei || undefined}>
                      <button
                        type="button"
                        data-ablage={ablage && !x.ausgefallen ? `termin:${x.id}` : undefined}
                        data-naechster={x.id === naechster || undefined}
                        data-ziel={istZiel || undefined}
                        onClick={() => hole(x.id)}
                        className="schuljahresband-knopf"
                      >
                        <span className="sr-only">
                          {x.lang}: {stand}
                          {x.datum === heute ? ` · ${t('termine.heute')}` : null}
                        </span>
                        {x.stufen.length ? (
                          <span
                            aria-hidden
                            key={rastet?.terminId === x.id ? rastet.n : 0}
                            className={cn('schuljahresband-stern', rastet?.terminId === x.id && 'plan-rastet')}
                          >
                            <StufenStern nr={x.stufen[0]} className="size-9" />
                            {x.stufen.length > 1 ? <span className="schuljahresband-mehr">+{x.stufen.length - 1}</span> : null}
                          </span>
                        ) : (
                          <span className="schuljahresband-stern" data-leer="" data-aus={x.ausgefallen || undefined} />
                        )}
                        <span aria-hidden className={cn('zeit text-18 leading-none font-bold', x.ausgefallen && 'line-through')}>
                          {Number(x.datum.slice(8))}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
