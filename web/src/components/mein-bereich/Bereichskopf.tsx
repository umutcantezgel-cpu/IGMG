import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Himmel } from '@/components/website/ornament/Himmel';
import { mitStrich } from '@/components/website/umbruch';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { BereichSchluessel } from './eintraege';
import { GEGENSTAND, NISCHENGLASUR } from './Gegenstaende';

/** Nische des Bereichs: derselbe Gegenstand wie auf der Startseite. Steht mit dem Fuß auf dem Brett des Kopfs. */
export function Kopfnische({ schluessel }: { schluessel: BereichSchluessel }) {
  return (
    <span className={cn('nische kopfnische bogenform', NISCHENGLASUR[schluessel] ?? NISCHENGLASUR.konto)}>
      <span className="nische-licht" />
      <svg viewBox="0 -6 120 126" className="nische-ding">
        {GEGENSTAND[schluessel]}
      </svg>
    </span>
  );
}

/**
 * Kopf der Seiten in „Mein Bereich“ (ADR 0055): eine Wand mit Bord, darauf steht der Gegenstand des Bereichs in seiner Nische –
 * wer auf der Startseite durch eine Nische geht, sieht ihn hier wieder. Der einzige Rückweg der Seite steht über dem Titel. Am
 * Telefon ist der Kopf flach (Rückweg, Titel, Zeichen), damit der Inhalt früh beginnt; der Untertitel steht erst ab 768 px.
 */
export function Bereichskopf({
  titel,
  untertitel,
  zurueck,
  marke,
  band,
}: {
  titel: string;
  untertitel?: string;
  zurueck: { label: string; ziel: Ziel };
  /** Nische des Bereichs oder Sternmarke einer Person */
  marke: ReactNode;
  /** Stoffband „So geht das“ (`holeHilfeband`), hängt oben neben der Nische */
  band?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-clip bg-licht-1 text-licht-text">
      <Himmel id="bereichskopf" reihen={[1, 3, 5]} auslauf="himmel-auslauf-links" className="-z-10 max-md:hidden" />
      <div
        className={cn(
          'hb-weiche relative mx-auto grid max-w-(--container-inhalt) grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 px-4 md:gap-x-10 md:px-8 lg:pe-16',
          band && 'md:grid-cols-[minmax(0,1fr)_auto_auto]',
        )}
      >
        <div className="flex min-w-0 flex-col pt-1 pb-4 md:pt-6 md:pb-12">
          <Link
            href={zurueck.ziel}
            prefetch={false}
            className={cn(
              '-ms-1 inline-flex min-h-12 max-w-full items-center gap-2 self-start pe-2 text-18 font-bold text-licht-text-2 no-underline outline-licht-text hover:text-licht-text hover:underline print:hidden',
              band && 'max-md:max-w-[calc(100%-6.5rem)] max-md:pe-0 max-[24rem]:text-16 gross:max-w-full',
            )}
          >
            <ArrowLeft aria-hidden className="size-5 shrink-0" />
            <span className="truncate">{zurueck.label}</span>
          </Link>
          <h1 className="text-30 leading-ueberschrift font-bold text-balance hyphens-auto md:mt-2 md:text-display-1">{mitStrich(titel)}</h1>
          {untertitel ? (
            <p className="mt-4 max-w-text text-24 leading-snug text-pretty text-licht-text-2 max-md:hidden">{untertitel}</p>
          ) : null}
        </div>
        {band}
        <div aria-hidden className="hb-weicht kopfmarke print:hidden">
          {marke}
        </div>
      </div>
      <span aria-hidden className="kopfbord" />
    </section>
  );
}
