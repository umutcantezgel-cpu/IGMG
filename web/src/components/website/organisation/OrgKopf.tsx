import { Gitter } from '@/components/website/ornament/Gitter';
import { cn } from '@/lib/utils';
import { Bild } from '../Bild';
import { FamilieDerVier } from './FamilieDerVier';
import { type Kuerzel, STIL } from './stil';

/**
 * Kopf einer Organisationsseite (ADR 0055): die ganze Fläche in der Farbe der Organisation, weiße Schrift, der Name
 * riesig, daneben der Achtstern „Familie der vier“ mit dem eigenen Segment in Gold. Eigener Kopf statt `PageHeader`: Dort
 * ist der Untertitel auf farbiger Fläche fest dunkel (`text-tinte-2`).
 */
export function OrgKopf({
  org,
  kennung,
  titel,
  untertitel,
  logoAlt,
}: {
  org: Kuerzel;
  kennung: string;
  titel: string;
  untertitel: string;
  logoAlt: string;
}) {
  const s = STIL[org];
  return (
    <section className={cn('relative isolate overflow-clip', s.voll)}>
      <Gitter
        art="acht"
        groesse={180}
        winkel={67.5}
        strich={1.5}
        className="absolute inset-0 -z-10 size-full platte-auslauf text-weiss opacity-20"
      />
      <div className="mx-auto grid max-w-(--container-inhalt) items-center gap-x-16 gap-y-6 px-4 py-12 md:px-8 md:py-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex min-w-0 flex-col items-start gap-5">
          <p className="flex items-center gap-4 font-display text-30 leading-none font-bold">
            <span className="rounded-md bg-weiss p-2">
              <Bild src={s.logo} alt={logoAlt} width={56} height={56} className="size-14" preload />
            </span>
            {kennung}
          </p>
          <h1 className="text-[clamp(2.75rem,1.5rem+5.6vw,7rem)] leading-none font-bold text-balance break-words">{titel}</h1>
          <p className="max-w-text text-24 leading-snug font-medium text-pretty md:text-30">{untertitel}</p>
        </div>
        <div className="flex justify-center lg:justify-end">
          <FamilieDerVier org={org} />
        </div>
      </div>
    </section>
  );
}
