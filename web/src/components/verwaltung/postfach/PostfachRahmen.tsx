import { Plus } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties, ReactNode } from 'react';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Button } from '@/components/ui/button';
import { Gitter } from '@/components/website/ornament/Gitter';
import { datumKurz, uhrzeitNackt } from '@/lib/i18n/format';
import { cn } from '@/lib/utils';
import type { UnterhaltungZeile } from '@/server/queries/verwaltung/postfach';

/** Zeitpunkt in der Liste, Europe/Berlin: „So., 11. Okt., 08:30“. */
const zeitListe = (d: Date) => `${datumKurz(d, 'de')}, ${uhrzeitNackt(d, 'de')}`;

/**
 * Rahmen des Postfachs (Blatt V09): links der Briefständer (ADR 0055) – jede Unterhaltung ein Umschlag, ungelesene
 * noch zu und versiegelt, das Siegel trägt die Zahl, die offene leuchtet –, rechts der Verlauf, der Leerzustand oder das Formular für eine neue Unterhaltung. Ab 900 px nebeneinander, darunter gestapelt.
 * `startseite` (nur die Nachrichten-Startseite): ohne Unterhaltungen eine Karte mit dem Weg zur ersten Unterhaltung statt des Rahmens.
 */
export async function PostfachRahmen({
  liste,
  aktivId,
  startseite,
  children,
}: {
  liste: UnterhaltungZeile[];
  aktivId?: string;
  startseite?: boolean;
  children: ReactNode;
}) {
  const [t, tk] = await Promise.all([getTranslations('verwaltung.postfach'), getTranslations('verwaltung.shell')]);
  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tk('gruppe.kommunikation')} einleitung={t('untertitel')} />
      {startseite && liste.length === 0 ? (
        <ListenLeer
          text={t('leerListe')}
          aktion={
            <Button asChild>
              <NextLink href="/verwaltung/postfach/neu">
                <Plus aria-hidden />
                {t('neu')}
              </NextLink>
            </Button>
          }
        />
      ) : (
        /* Ab 900 px links der Briefständer, rechts der aufgeschlagene Brief (Raster 2 : 3) */
        <div className="flex flex-col gap-6 verwaltung:grid verwaltung:min-h-130 verwaltung:grid-cols-5 verwaltung:items-start verwaltung:gap-8">
          <section
            aria-labelledby="postfach-unterhaltungen"
            className="relative isolate flex min-w-0 flex-col gap-4 overflow-clip border-t-8 border-koralle bg-gruen-950 p-4 text-weiss md:p-5 verwaltung:col-span-2"
          >
            <Gitter art="acht" groesse={110} winkel={67.5} strich={1.6} className="absolute inset-0 -z-10 size-full text-gold opacity-20" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="postfach-unterhaltungen" className="text-24">
                {t('unterhaltungen')}
              </h2>
              <Button asChild variant="aufDunkel">
                <NextLink href="/verwaltung/postfach/neu">
                  <Plus aria-hidden />
                  {t('neu')}
                </NextLink>
              </Button>
            </div>
            {liste.length === 0 ? (
              <p className="text-gruen-100">{t('leerListe')}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {liste.map((z, i) => {
                  const aktiv = z.id === aktivId;
                  const neu = z.ungelesen > 0;
                  return (
                    <li key={z.id} className="wandfliese" style={{ '--i': Math.min(i, 8) } as CSSProperties}>
                      <NextLink
                        href={`/verwaltung/postfach/${z.id}`}
                        aria-current={aktiv ? 'page' : undefined}
                        className={cn(
                          'group relative flex min-h-12 druck flex-col gap-1 bg-weiss p-4 text-tinte no-underline outline-offset-2 outline-gold transition-[background-color,box-shadow] duration-(--dauer-rueckmeldung) hover:bg-lampe hover:text-tinte',
                          neu && 'pt-12',
                          aktiv && 'bg-lampe shadow-[inset_0.5rem_0_0_var(--color-koralle)]',
                        )}
                      >
                        {/* Ungelesen: Der Umschlag ist noch zu und versiegelt; das Siegel trägt die Zahl */}
                        {neu ? (
                          <>
                            <svg
                              viewBox="0 0 100 20"
                              preserveAspectRatio="none"
                              aria-hidden
                              className="absolute inset-x-0 top-0 h-9 w-full fill-gruen-100 stroke-rand"
                            >
                              <path d="M0 0 50 19 100 0" strokeWidth="1.500" vectorEffect="non-scaling-stroke" />
                            </svg>
                            <span
                              aria-hidden
                              className="absolute top-2.5 left-1/2 grid size-12 -translate-x-1/2 place-items-center bg-koralle font-display text-18 font-bold text-weiss sternform"
                            >
                              {z.ungelesen}
                            </span>
                          </>
                        ) : null}
                        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                          <span className={cn('min-w-0 text-18 break-words', neu ? 'font-bold' : 'font-normal')}>{z.betreff}</span>
                          <time dateTime={z.letzteNachrichtAm.toISOString()} className="shrink-0 text-16 text-tinte-2">
                            {zeitListe(z.letzteNachrichtAm)}
                          </time>
                        </span>
                        <span className="truncate text-16 text-tinte-2">
                          {z.mit.length ? t('mit', { namen: z.mit.join(', ') }) : t('ohneTeilnehmende')}
                        </span>
                        {z.vorschau ? <span className="truncate text-16 text-tinte-2">{z.vorschau}</span> : null}
                        {neu ? <span className="text-16 font-bold text-koralle">{t('ungelesen', { anzahl: z.ungelesen })}</span> : null}
                      </NextLink>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          <div className="flex min-w-0 flex-1 flex-col self-stretch verwaltung:col-span-3">{children}</div>
        </div>
      )}
    </>
  );
}
