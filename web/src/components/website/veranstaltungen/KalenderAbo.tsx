import { CalendarPlus, ChevronDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { Locale } from '@/i18n/routing';
import { basisUrl } from '@/lib/seo/metadaten';

/** Datei- und Abo-Name des Veranstaltungsfeeds (wie im Feed-Namen der Route). */
const DATEI = 'igmg-wetzlar-veranstaltungen.ics';

/**
 * Abo-Adresse eines Feeds (K-19): dieselbe öffentliche Adresse wie die Metadaten, das Schema `https` durch
 * `webcal` ersetzt. Gerät und Kalenderprogramm fragen dann nach einem Abo, das sich selbst aktualisiert.
 */
export function webcalAdresse(pfad: string): string {
  return `${basisUrl().replace(/^https?:\/\//, 'webcal://')}${pfad}`;
}

const KNOPF =
  'inline-flex min-h-14 items-center justify-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss druck';

const TEXTLINK =
  'inline-flex min-h-12 items-center text-20 font-bold text-tinte underline decoration-2 underline-offset-6 hover:text-tinte hover:decoration-4';

/**
 * Kalender-Abo am Ende der Veranstaltungsliste (K-19): der farbige Bruch der Seite – vollbreite Goldglasur, Titel groß,
 * ein Satz und zwei Handlungen. „Abonnieren“ ist der primäre Knopf (webcal-Adresse), „Datei laden“ lädt dieselben Termine
 * als .ics. Die Hilfe für Apple, Google und Outlook klappt auf (B-03); ein Pfeil zeigt den Zustand, die https-Adresse
 * steht darin zum Kopieren. Reine Server-Komponente.
 */
export async function KalenderAbo({ sprache }: { sprache: Locale }) {
  const t = await getTranslations('veranstaltungen');
  const pfad = `/api/ical/${sprache}/veranstaltungen`;
  return (
    <section aria-labelledby="kalender-abo" className="goldbuehne relative isolate overflow-clip text-tinte">
      <Gitter
        art="acht"
        groesse={161}
        winkel={67.5}
        strich={1.8}
        className="absolute inset-0 -z-10 size-full platte-auslauf text-gold-tief opacity-45"
      />
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-8 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex flex-col gap-5">
          <h2 id="kalender-abo" className="text-display-2 font-bold text-balance">
            {t('aboTitel')}
          </h2>
          <p className="max-w-text text-20 leading-einleitung text-pretty">{t('aboText')}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-8 gap-y-3">
            <a href={webcalAdresse(pfad)} className={KNOPF}>
              <CalendarPlus aria-hidden className="size-6" />
              {t('aboAbonnieren')}
            </a>
            <a href={pfad} download={DATEI} className={TEXTLINK}>
              {t('aboDatei')}
            </a>
          </div>
        </div>
        <details className="group self-end border-t-2 border-tinte pt-2 lg:col-start-1">
          <summary className={`${TEXTLINK} cursor-pointer list-none gap-3`}>
            <ChevronDown
              aria-hidden
              className="size-6 shrink-0 ease-eintritt group-open:rotate-180 motion-safe:transition motion-safe:duration-(--dauer-wechsel)"
            />
            {t('aboHilfe')}
          </summary>
          <div className="tritt-auf mt-3 flex max-w-text flex-col gap-4 text-18">
            <ul className="flex flex-col gap-3">
              {t.rich('aboHilfeText', {
                zeile: (c) => <li>{c}</li>,
                strong: (c) => <strong>{c}</strong>,
              })}
            </ul>
            <code className="block rounded-md bg-papier px-4 py-3 text-16 break-all select-all">{`${basisUrl()}${pfad}`}</code>
          </div>
        </details>
      </div>
    </section>
  );
}
