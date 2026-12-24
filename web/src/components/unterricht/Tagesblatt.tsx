import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { mitStrich } from '@/components/website/umbruch';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import { localeFuer } from '@/lib/lernen/ansicht';
import { cn } from '@/lib/utils';

/** „Anwesenheit erfassen“ auf dem Blatt: die eine goldene Taste */
export const KNOPF_BLATT =
  'inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-3 rounded-pill bg-gold px-6 text-20 leading-tight font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss max-sm:w-full sm:self-start gross:px-3 gross:[&>svg]:hidden';

/** Teile eines Kalendertags für das Blatt, z. B. „26“, „Samstag“, „Dezember 2026“ */
export function blattdatum(datum: string, sprache: string) {
  const teil = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(localeFuer(sprache), { ...o, timeZone: 'UTC' }).format(new Date(`${datum}T12:00:00Z`));
  return { tag: Number(datum.slice(8, 10)), wochentag: teil({ weekday: 'long' }), monat: teil({ month: 'long', year: 'numeric' }) };
}

/**
 * Tagesblatt der Lehrkraft (ADR 0055) nach dem türkischen Abreißkalender (Takvim): An der dunklen Wand hängt der Block mit einem
 * Blatt – Tag als große Ziffer, daneben der Unterricht. Auf „Unterricht“ ist es das heutige, in der Gruppe das der laufenden oder
 * nächsten Stunde. `fuss` hängt unter der Perforation (Termine, die noch auf die Anwesenheit warten).
 */
export function Tagesblatt({
  id,
  zurueck,
  titel,
  untertitel,
  untertitelImmer = false,
  neben,
  blattTitel,
  datum,
  sprache,
  children,
  schluss,
  fuss,
  ankunft,
  band,
}: {
  id: string;
  zurueck: { label: string; ziel: Ziel };
  titel: string;
  untertitel?: string;
  /** Seite einer Gruppe: Untertitel (Zeiten) auch am Telefon, Name am Rechner etwas kleiner; sonst beginnt am Telefon gleich das Blatt */
  untertitelImmer?: boolean;
  /** Unter dem Titel an der Wand, erst ab 1024 px */
  neben?: ReactNode;
  blattTitel: string;
  /** Kalendertag „JJJJ-MM-TT“ */
  datum: string;
  sprache: 'de' | 'tr' | 'en';
  children: ReactNode;
  /** Abschluss der gehaltenen Stunde (`Schlussblatt`), steht vor allem anderen unter der Perforation */
  schluss?: ReactNode;
  fuss?: ReactNode;
  /** Sprungmarke, die auf dem Blatt fehlen kann: Findet Next dafür auch keinen Namen, rollt es gar nicht, und man landet mitten auf der Seite */
  ankunft?: string;
  /** Stoffband „So geht das“ an der Kopfzeile, neben dem Rückweg */
  band?: ReactNode;
}) {
  const { tag, wochentag, monat } = blattdatum(datum, sprache);
  return (
    <div className="relative isolate overflow-clip bg-gruen-950 text-weiss">
      {ankunft ? <span aria-hidden {...{ name: ankunft }} className="absolute top-0 scroll-mt-96" /> : null}
      <Gitter
        art="acht"
        groesse={170}
        winkel={67.5}
        strich={1.6}
        className="absolute inset-0 -z-10 size-full mask-l-from-40% mask-l-to-90% text-gold opacity-40"
      />
      <div className="hb-weiche relative mx-auto grid max-w-(--container-inhalt) gap-x-14 gap-y-6 px-4 pt-1 pb-8 md:px-8 md:pt-6 md:pb-16 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-center">
        <div className="flex min-w-0 flex-col">
          <Link
            href={zurueck.ziel}
            prefetch={false}
            className={cn(
              '-ms-1 inline-flex min-h-12 max-w-full items-center gap-2 self-start pe-2 text-18 font-bold text-gruen-100 no-underline outline-weiss hover:text-weiss hover:underline print:hidden',
              band && 'max-w-[calc(100%-8.5rem)] gross:max-w-full',
            )}
          >
            <ArrowLeft aria-hidden className="size-5 shrink-0" />
            <span className="truncate">{zurueck.label}</span>
          </Link>
          <h1
            className={cn(
              'text-30 leading-ueberschrift font-bold text-balance hyphens-auto md:mt-2 md:text-48',
              untertitelImmer ? 'xl:text-anzeige-64' : 'xl:text-display-1',
            )}
          >
            {mitStrich(titel)}
          </h1>
          {untertitel ? (
            <p
              className={cn(
                'text-18 leading-snug text-pretty text-gruen-100 max-md:mt-1.5 md:mt-4 md:text-24',
                !untertitelImmer && 'max-md:hidden',
              )}
            >
              {untertitel}
            </p>
          ) : null}
          {neben ? <div className="mt-12 max-lg:hidden">{neben}</div> : null}
        </div>
        {band}
        <section id={id} aria-labelledby={`${id}-titel`} className="tagesblatt scroll-mt-6 text-tinte">
          <span aria-hidden className="tagesblatt-schiene" />
          <div className="flex items-baseline justify-between gap-3 bg-koralle px-5 pt-5 pb-2.5 font-display text-18 font-bold text-weiss md:px-8 md:pt-7 md:pb-3 md:text-24 gross:flex-wrap gross:gap-y-0">
            <h2 id={`${id}-titel`} className="font-display text-20 font-bold min-[26rem]:text-24 md:text-30">
              {blattTitel}
            </h2>
            <span className="shrink-0 gross:shrink">{monat}</span>
          </div>
          <div className="grid md:grid-cols-[auto_minmax(0,1fr)]">
            <time
              dateTime={datum}
              className="flex items-end gap-4 px-5 pt-5 pb-4 md:flex-col md:items-center md:justify-center md:gap-0 md:border-r-2 md:border-tinte md:px-10 md:py-8 gross:flex-wrap"
            >
              <span className="zeit text-anzeige-96 leading-[0.8] text-koralle md:text-anzeige-144">{tag}</span>
              <span className="flex flex-col md:mt-5 md:items-center">
                <span className="font-display text-24 leading-tight font-bold md:text-30 gross:text-20">{wochentag}</span>
                <span className="text-16 text-tinte-2 md:text-18">{hijriText(datum, sprache)}</span>
              </span>
            </time>
            <div className="flex min-w-0 flex-col justify-center px-5 pb-6 max-md:border-t-2 max-md:border-tinte md:px-8 md:py-6">
              {children}
            </div>
          </div>
          {schluss || fuss ? (
            <div className="blattfuss px-5 md:px-8">
              {schluss ? <div className="blattschluss">{schluss}</div> : null}
              {fuss}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
