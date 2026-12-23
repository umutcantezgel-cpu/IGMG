import { ArrowRight } from 'lucide-react';
import { Stern8 } from '@/components/website/Icons';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';
import { Bild } from '../Bild';
import { Handwerk, TORFORM } from './handwerk/Handwerk';
import { type Kuerzel, SLUG, STIL } from './stil';

/**
 * Tor einer Organisation (ADR 0055, vorher Karte C08): oben ihr Handwerk in ihrer Bogenform, darunter die Schwelle in ihrer
 * Farbe mit Logo und Namen; das ganze Tor führt zur Organisationsseite. `aktuell` (H-E05): die Organisation, deren Seite offen
 * ist – Schwelle in heller Tönung, Name als Text, „Diese Seite“ mit Achtstern statt Pfeil.
 */
export function OrgKarte({
  kuerzel,
  name,
  nameLang,
  linkLabel,
  kurz,
  beschreibung,
  aktuell = false,
  aktuellText,
  flach = false,
}: {
  kuerzel: Kuerzel;
  name: string;
  nameLang?: string;
  linkLabel?: string;
  kurz: string;
  beschreibung: string;
  aktuell?: boolean;
  aktuellText?: string;
  /** Ab 64rem niedriger, Logo neben dem Namen: am Ende einer Organisationsseite, deren Kopf die Tore schon groß zeigt */
  flach?: boolean;
}) {
  const s = STIL[kuerzel];
  return (
    <article className="group relative isolate flex h-full flex-col">
      <span aria-hidden className={cn('relative block h-40', flach ? 'sm:h-56 lg:h-48' : 'sm:h-72 lg:h-80', TORFORM[kuerzel])}>
        <span className="absolute inset-0 block motion-safe:transition-transform motion-safe:duration-(--dauer-wechsel) motion-safe:ease-eintritt motion-safe:group-hover:scale-110">
          <Handwerk org={kuerzel} id={`karte-${kuerzel}`} />
        </span>
      </span>
      <div
        className={cn(
          'flex flex-1 flex-col gap-2 p-3 pt-4 md:p-6',
          flach && 'lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:content-start lg:gap-x-4 lg:gap-y-0.5 lg:p-5 lg:*:col-start-2',
          aktuell ? s.tint : s.voll,
        )}
      >
        <span className={cn('flex self-start rounded-md bg-weiss p-1.5', flach && 'lg:col-start-1! lg:row-span-3')}>
          <Bild src={s.logo} alt="" width={64} height={64} className={cn('size-10', flach ? 'md:max-lg:size-14' : 'md:size-14')} />
        </span>
        <h3 className={cn('mt-2 text-20 leading-tight font-bold text-balance break-words', flach ? 'md:text-24 lg:mt-0' : 'md:text-30')}>
          {aktuell ? (
            name
          ) : (
            <Link
              href={{ pathname: '/organisationen/[organisation]', params: { organisation: SLUG[kuerzel] } }}
              lang={nameLang}
              aria-label={linkLabel}
              className="text-current no-underline outline-weiss after:absolute after:inset-0 hover:text-current focus-visible:outline-none focus-visible:after:outline-4 focus-visible:after:-outline-offset-8 focus-visible:after:outline-weiss"
            >
              {name}
            </Link>
          )}
        </h3>
        <p className="text-18 leading-snug font-bold">{kurz}</p>
        <p className={cn('mb-auto text-18 leading-snug text-pretty max-md:hidden', flach ? 'pb-1' : 'pb-4')}>{beschreibung}</p>
        {aktuell ? (
          <span className={cn('mt-auto inline-flex min-h-12 items-center gap-2 text-18 font-bold', s.ink)}>
            <Stern8 aria-hidden className="size-5" />
            {aktuellText}
          </span>
        ) : (
          <ArrowRight
            aria-hidden
            className={cn(
              'mt-auto size-9 self-start stroke-[1.5] motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-3',
              flach ? 'lg:my-1.5' : 'md:size-12',
            )}
          />
        )}
      </div>
    </article>
  );
}
