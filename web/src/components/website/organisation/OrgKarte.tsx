import { ArrowUpRight } from 'lucide-react';
import { Stern8 } from '@/components/website/Icons';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';
import { Bild } from '../Bild';
import { type Kuerzel, SLUG, STIL } from './stil';

/**
 * Platte einer Organisation (ADR 0055, vorher Karte C08): die ganze Fläche in der Farbe der Organisation, Logo auf Weiß,
 * der Name groß; die ganze Platte führt zur Organisationsseite. Am Telefon ein flacher Streifen ohne Beschreibung. `aktuell` (H-E05): die Organisation, deren Seite offen ist
 * – helle Tönung mit Rand statt voller Farbe, Name als Text, „Diese Seite“ mit Achtstern statt Pfeil.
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
}: {
  kuerzel: Kuerzel;
  name: string;
  nameLang?: string;
  linkLabel?: string;
  kurz: string;
  beschreibung: string;
  aktuell?: boolean;
  aktuellText?: string;
}) {
  const s = STIL[kuerzel];
  return (
    <article
      className={cn(
        // Telefon: flacher Streifen (Logo, Name, Pfeil), ab sm die hohe Platte
        'group relative isolate grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 overflow-hidden rounded-lg p-4 sm:flex sm:min-h-88 sm:flex-col sm:items-stretch sm:gap-3 sm:p-6',
        aktuell ? cn('border-2', s.tint, s.akzent) : s.voll,
      )}
    >
      {aktuell ? null : (
        <Gitter
          art="acht"
          groesse={150}
          winkel={67.5}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-weiss opacity-25 motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:ease-eintritt motion-safe:group-hover:scale-110"
        />
      )}
      <span className="row-span-2 flex self-start rounded-md bg-weiss p-1.5 sm:p-2">
        <Bild src={s.logo} alt="" width={64} height={64} className="size-12 sm:size-16" />
      </span>
      <h3 className="self-end text-24 leading-tight font-bold text-balance break-words sm:mt-4 sm:self-auto sm:text-30">
        {aktuell ? (
          name
        ) : (
          <Link
            href={{ pathname: '/organisationen/[organisation]', params: { organisation: SLUG[kuerzel] } }}
            lang={nameLang}
            aria-label={linkLabel}
            className="text-current no-underline outline-weiss after:absolute after:inset-0 after:rounded-lg hover:text-current"
          >
            {name}
          </Link>
        )}
      </h3>
      <p className="self-start text-18 leading-snug font-bold max-sm:col-start-2 max-sm:row-start-2 sm:self-auto sm:text-20">{kurz}</p>
      <p className="mb-auto pb-4 text-18 leading-snug text-pretty max-sm:hidden">{beschreibung}</p>
      {aktuell ? (
        <span
          className={cn(
            'inline-flex items-center gap-2 text-18 font-bold max-sm:col-span-2 max-sm:col-start-2 max-sm:pt-1 sm:min-h-12',
            s.ink,
          )}
        >
          <Stern8 aria-hidden className="size-5" />
          {aktuellText}
        </span>
      ) : (
        <span
          aria-hidden
          className="flex size-12 items-center justify-center rounded-pill border-2 border-current motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-eintritt motion-safe:group-hover:rotate-45 max-sm:col-start-3 max-sm:row-span-2 max-sm:row-start-1"
        >
          <ArrowUpRight className="size-5" />
        </span>
      )}
    </article>
  );
}
