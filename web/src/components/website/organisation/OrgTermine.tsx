import { ArrowRight, CalendarPlus } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { terminDatum, uhrzeitText } from '@/components/website/veranstaltungen/terminText';
import { Text, textMitSprache } from '@/components/website/Text';
import { webcalAdresse } from '@/components/website/veranstaltungen/KalenderAbo';
import { Link } from '@/i18n/link';
import { uhrzeitNackt } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';
import { type Kuerzel, MEHR_LINK, SLUG } from './stil';

/**
 * Programm der Organisation als Zeilen auf voller Farbe (ADR 0055): die Uhrzeit so groß wie eine Überschrift, daneben Tag
 * oder Rhythmus, Titel und kurze Beschreibung. Der Titel führt zur Veranstaltungsseite, die ganze Zeile ist klickbar.
 * Ganztägige Termine zeigen den Hinweis statt „00:00 Uhr“ (Befund H-FIX3, wie `terminText`). Darunter der Abo-Link auf den
 * Feed dieser Organisation (K-19, webcal).
 */
export async function OrgTermine({
  termine,
  sprache,
  org,
  weiter,
}: {
  termine: VeranstaltungsDaten[];
  sprache: Sprache;
  org: Kuerzel;
  /** Weg zu allen Veranstaltungen, steht vor dem Abo-Link */
  weiter: ReactNode;
}) {
  const t = await getTranslations('karten');
  const ta = await getTranslations('organisation');
  const zeilen = await Promise.all(termine.map(async (v) => ({ v, datum: await terminDatum(v, sprache) })));
  return (
    <>
      <ul className="flex flex-col border-b-2 border-current">
        {zeilen.map(({ v, datum }) => {
          const titel = textMitSprache(v.titel, sprache);
          const zeit = uhrzeitText(v, sprache, t('ganztaegig')) ?? '';
          // Beginn groß, das Ende klein daneben; ohne Uhrzeit steht der Hinweis als Ganzes
          const beginn = uhrzeitNackt(new Date(v.beginn), sprache);
          const gross = !v.ganztaegig && zeit.startsWith(beginn) ? beginn : '';
          return (
            <li
              key={v.id}
              className="group relative grid items-start gap-x-10 gap-y-2 border-t-2 border-current py-6 transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte/20 md:grid-cols-[minmax(min-content,5fr)_minmax(0,7fr)_auto] md:py-8 lg:max-xl:gap-x-6"
            >
              <p className="flex flex-wrap items-baseline gap-x-1 zeit font-bold">
                {gross ? <span className="text-ziffer leading-none!">{gross}</span> : null}
                <span className="text-24 leading-tight">{zeit.slice(gross.length)}</span>
              </p>
              <div className="flex min-w-0 flex-col gap-1.5 md:pt-1">
                <p className="text-20 leading-snug font-medium">{datum}</p>
                <h3 lang={titel.lang} className="text-30 leading-tight font-bold text-balance md:text-36">
                  <Link
                    href={{ pathname: '/veranstaltungen/[slug]', params: { slug: v.slug } }}
                    className="text-current no-underline outline-current after:absolute after:inset-0 hover:text-current"
                  >
                    {titel.text}
                  </Link>
                </h3>
                <Text feld={v.kurztext} sprache={sprache} als="p" platzhalter className="max-w-text text-18 leading-normal text-pretty" />
              </div>
              <span
                aria-hidden
                className="flex size-12 items-center justify-center rounded-pill border-2 border-current motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-1 max-md:hidden"
              >
                <ArrowRight className="size-5" />
              </span>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-x-12 gap-y-2">
        {weiter}
        <a href={webcalAdresse(`/api/ical/${sprache}/organisation/${SLUG[org]}`)} className={MEHR_LINK}>
          <CalendarPlus aria-hidden className="size-5" />
          {ta('aboTermine')}
        </a>
      </div>
    </>
  );
}
