'use client';

import '@/app/gestaltung/zettelbrett.css';
import { Check, CornerUpLeft, GripVertical, Hammer } from 'lucide-react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useRef, useState, useTransition } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Zuggeist } from '@/components/verwaltung/bewegung/Reihenzug';
import { useZiehen } from '@/components/verwaltung/lernen/ziehen';
import { gleite } from '@/lib/gestaltung/gleiten';
import { cn } from '@/lib/utils';
import type { TicketPrioritaet } from '@/lib/validierung/ticket';
import type { TicketZustand } from '@/server/actions/tickets';
import { PILLE, PRIORITAET_TON, ticketNummer } from './anzeige';
import { LEISTEN, type Leiste } from './leisten';

export type Zettel = {
  id: string;
  nummer: number;
  titel: string;
  /** Kategorie, Organisation und Datum, fertig formuliert */
  angaben: string[];
  prioritaet: TicketPrioritaet;
  status: Leiste;
  /** Darf diese Person den Stand ändern? Der Server prüft es bei jedem Schritt erneut. */
  bearbeiten: boolean;
};

const RANG: Record<TicketPrioritaet, number> = { dringend: 0, hoch: 1, mittel: 2, niedrig: 3 };
const NADEL: Record<TicketPrioritaet, string> = {
  dringend: 'bg-fehler',
  hoch: 'bg-koralle',
  mittel: 'bg-gold',
  niedrig: 'bg-salbei',
};
/** Leichte Neigung je Zettel, aus der Nummer, damit Server und Browser dasselbe zeichnen */
const NEIGUNG = ['-0.9deg', '0.7deg', '-0.4deg', '1deg', '0deg'];

const VOR: Partial<Record<Leiste, Leiste>> = { offen: 'in_bearbeitung', in_bearbeitung: 'geloest' };
const ZURUECK: Partial<Record<Leiste, Leiste>> = { in_bearbeitung: 'offen', geloest: 'in_bearbeitung' };

/**
 * Zettelbrett (Welle 28, ADR 0055): Jedes Ticket hängt als Zettel an der Leiste seines Stands. Der Knopf auf dem Zettel hängt ihn eine
 * Leiste weiter, der kleine daneben wieder zurück; stehen alle drei Leisten nebeneinander, lässt er sich auch ziehen. Der Zettel ist
 * sofort drüben, der Server zieht nach; lehnt er ab, hängt der Zettel wieder an seinem Platz.
 */
export function Zettelbrett({
  zettel,
  weitere,
  aktion,
}: {
  zettel: Zettel[];
  /** Ältere gelöste Tickets, die nur in der Liste stehen */
  weitere: number;
  aktion: (vorher: TicketZustand, fd: FormData) => Promise<TicketZustand>;
}) {
  const t = useTranslations('verwaltung.tickets');
  const flaeche = useRef<HTMLDivElement>(null);
  const [, starte] = useTransition();
  /** Umgehängt, aber vom Server noch nicht bestätigt */
  const [unterwegs, setUnterwegs] = useState<Record<string, Leiste>>({});
  const [zuletzt, setZuletzt] = useState<string | null>(null);
  const [meldung, setMeldung] = useState<{ text: string; fehler?: boolean } | null>(null);

  const stand = (z: Zettel) => unterwegs[z.id] ?? z.status;

  const haenge = (z: Zettel, nach: Leiste, ab?: DOMRect) => {
    const alt = flaeche.current?.querySelector<HTMLElement>(`[data-gleitet="${z.id}"]`);
    const mitFokus = alt?.contains(document.activeElement);
    if (alt && ab) {
      // Losgelassen: Der Weg beginnt dort, wo der Zettel am Zeiger hing
      const lage = alt.getBoundingClientRect();
      alt.style.translate = `${ab.left - lage.left}px ${ab.top - lage.top}px`;
    }
    gleite(flaeche.current, () =>
      flushSync(() => {
        setUnterwegs((u) => ({ ...u, [z.id]: nach }));
        setZuletzt(z.id);
        setMeldung({ text: t('brett.gewandert', { nummer: ticketNummer(z.nummer), leiste: t(`status.${nach}`) }) });
      }),
    );
    if (mitFokus) flaeche.current?.querySelector<HTMLElement>(`[data-gleitet="${z.id}"] button`)?.focus({ preventScroll: true });
    starte(async () => {
      const fd = new FormData();
      fd.set('id', z.id);
      fd.set('status', nach);
      fd.set('prioritaet', z.prioritaet);
      let fehler: string | undefined;
      try {
        fehler = (await aktion({}, fd)).fehler;
      } catch {
        fehler = 'verbindung';
      }
      starte(() => {
        // Ab jetzt gilt der Stand des Servers: nach dem Erfolg der neue, nach einer Ablehnung der alte
        setUnterwegs(({ [z.id]: _, ...rest }) => rest);
        if (fehler) setMeldung({ text: `${ticketNummer(z.nummer)}: ${t(`fehler.${fehler as 'keinRecht'}`)}`, fehler: true });
      });
    });
  };

  const { zug, geistRef, griff } = useZiehen<{ id: string; status: Leiste }>({
    darfAblegen: (q, ziel) => ziel !== q.status && LEISTEN.includes(ziel as Leiste),
    ablegen: (q, ziel) => {
      const z = zettel.find((x) => x.id === q.id);
      if (z) haenge(z, ziel as Leiste, geistRef.current?.getBoundingClientRect());
    },
    abgebrochen: () => undefined,
  });
  const gezogen = zug ? zettel.find((z) => z.id === zug.id) : undefined;

  return (
    <div ref={flaeche} className="zettelbrett flex flex-col gap-3">
      <div className="brett-leisten border-t-6 border-koralle bg-gruen-950 max-md:-mx-4">
        {LEISTEN.map((leiste) => {
          const hier = zettel
            .filter((z) => stand(z) === leiste)
            .sort((a, b) => (leiste === 'geloest' ? 0 : RANG[a.prioritaet] - RANG[b.prioritaet]));
          return (
            <section
              key={leiste}
              data-ablage={leiste}
              data-ziel={zug?.ziel === leiste ? '' : undefined}
              aria-labelledby={`brett-${leiste}`}
              className="brett-leiste flex min-w-0 flex-col px-4 pt-5 pb-10 not-first:border-l-2 not-first:border-gruen-800 lg:px-5"
            >
              <h2 id={`brett-${leiste}`} className="flex items-baseline justify-between gap-3 font-display text-24 font-bold text-weiss">
                {t(`status.${leiste}`)}
                <span className="zeit text-30 leading-none text-gold">{hier.length}</span>
              </h2>
              <span aria-hidden className="relative z-1 mt-3 block h-3 bg-gold shadow-[0_0.375rem_0.5rem_-0.125rem_rgb(0_0_0/0.5)]" />
              {hier.length ? (
                <ol className="flex flex-col gap-6 pt-4">
                  {hier.map((z) => {
                    const vor = VOR[leiste];
                    const zurueck = ZURUECK[leiste];
                    return (
                      <li
                        key={z.id}
                        data-gleitet={z.id}
                        data-neu={zuletzt === z.id ? '' : undefined}
                        data-gezogen={zug?.id === z.id ? '' : undefined}
                        className="brett-zettel"
                      >
                        <article
                          data-taglicht
                          style={{ '--neigung': NEIGUNG[z.nummer % NEIGUNG.length] } as React.CSSProperties}
                          className="brett-papier relative flex flex-col gap-3 bg-weiss px-4 pt-6 pb-4 text-tinte"
                        >
                          <span
                            aria-hidden
                            className={cn('absolute -top-3 left-1/2 size-7 -translate-x-1/2 sternform', NADEL[z.prioritaet])}
                          />
                          <div className="flex min-h-8 items-center gap-3">
                            <span className="zeit text-24 leading-none">{ticketNummer(z.nummer)}</span>
                            <span className={cn(PILLE, PRIORITAET_TON[z.prioritaet])}>
                              <span className="sr-only">{t('spalte.prioritaet')}: </span>
                              {t(`prioritaet.${z.prioritaet}`)}
                            </span>
                            {z.bearbeiten ? (
                              <span
                                aria-hidden
                                {...griff({ id: z.id, status: leiste })}
                                className="brett-griff relative z-2 -my-2 -mr-3 ml-auto size-12 cursor-grab touch-none place-items-center text-tinte-3 select-none hover:text-tinte"
                              >
                                <GripVertical className="size-6" />
                              </span>
                            ) : null}
                          </div>
                          <h3 className="text-20 leading-tight font-bold text-pretty">
                            <NextLink
                              href={`/verwaltung/tickets/${z.id}`}
                              className="text-tinte no-underline after:absolute after:inset-0 hover:underline"
                            >
                              {z.titel}
                            </NextLink>
                          </h3>
                          <p className="text-16 leading-snug text-tinte-2">{z.angaben.join(' · ')}</p>
                          {z.bearbeiten ? (
                            <div className="relative z-1 flex items-center gap-2">
                              {vor ? (
                                <Button
                                  type="button"
                                  onClick={() => haenge(z, vor)}
                                  aria-label={`${ticketNummer(z.nummer)}: ${t(`brett.schritt.${leiste as 'offen'}`)}`}
                                  className="flex-1"
                                >
                                  {leiste === 'offen' ? <Hammer aria-hidden /> : <Check aria-hidden />}
                                  {t(`brett.schritt.${leiste as 'offen'}`)}
                                </Button>
                              ) : null}
                              {zurueck ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size={vor ? 'icon' : 'default'}
                                  onClick={() => haenge(z, zurueck)}
                                  aria-label={`${ticketNummer(z.nummer)}: ${t(`brett.zurueck.${leiste as 'geloest'}`)}`}
                                  title={t(`brett.zurueck.${leiste as 'geloest'}`)}
                                  className={vor ? undefined : 'flex-1'}
                                >
                                  <CornerUpLeft aria-hidden />
                                  {vor ? null : t(`brett.zurueck.${leiste as 'geloest'}`)}
                                </Button>
                              ) : null}
                            </div>
                          ) : null}
                        </article>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="mt-6 grid min-h-32 place-items-center border-2 border-dashed border-salbei px-4 text-center text-18 text-minze">
                  {t('brett.frei')}
                </p>
              )}
              {leiste === 'geloest' && weitere ? (
                <NextLink
                  href="/verwaltung/tickets?status=geloest"
                  className="mt-6 inline-flex min-h-12 items-center self-start text-18 font-bold text-weiss underline decoration-gold decoration-2 underline-offset-6"
                >
                  {t('brett.weitere', { anzahl: weitere })}
                </NextLink>
              ) : null}
            </section>
          );
        })}
      </div>
      <p role="status" className={cn('min-h-7 text-18 font-bold empty:invisible', meldung?.fehler ? 'text-fehler' : 'text-gruen-800')}>
        {meldung?.text}
      </p>
      {gezogen ? (
        <Zuggeist geistRef={geistRef}>
          <span className="zeit whitespace-nowrap">{ticketNummer(gezogen.nummer)}</span>
          {gezogen.titel}
        </Zuggeist>
      ) : null}
    </div>
  );
}
