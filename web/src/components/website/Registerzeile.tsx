import { ArrowRight, ExternalLink } from 'lucide-react';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Fliese, type FliesenTon } from './ornament/Fliese';

/**
 * Register (ADR 0055): vollbreite Zeilen mit kräftiger Linie statt gleicher Karten – die Liste selbst ist das Bild.
 * Spalten: `vorn` (Zeit, Nummer, Jahr), Titel mit Zusatz im leisen Ton, rechts Fliese oder Pfeil. Die ganze Zeile ist der
 * Link; ohne `href` bleibt sie eine ruhige Angabe.
 */
export function Register({ children, geordnet = false, className }: { children: ReactNode; geordnet?: boolean; className?: string }) {
  const L = geordnet ? 'ol' : 'ul';
  return <L className={cn('flex flex-col border-b-2 border-current', className)}>{children}</L>;
}

export function Registerzeile({
  href,
  extern = false,
  vorn,
  titel,
  titelLang,
  zusatz,
  text,
  textLang,
  angaben,
  fliese,
  rechts,
  gross = false,
  stufe = 3,
  className,
}: {
  /** Fertige Adresse (lokalisiert) */
  href?: string;
  extern?: boolean;
  vorn?: ReactNode;
  titel: ReactNode;
  titelLang?: string;
  /** Zweiter Ton in Titelgröße: Zustand oder Rhythmus („jeden Dienstag, 14:00“) */
  zusatz?: ReactNode;
  text?: ReactNode;
  textLang?: string;
  /** Kleine Angaben unter dem Text */
  angaben?: ReactNode;
  fliese?: { kennung: string; ton?: FliesenTon };
  /** Statt des Pfeils, z. B. eine Zahl */
  rechts?: ReactNode;
  gross?: boolean;
  stufe?: 2 | 3 | 4;
  className?: string;
}) {
  const H = `h${stufe}` as const;
  const linkKlasse = 'text-current no-underline outline-current after:absolute after:inset-0 hover:text-current';
  return (
    <li
      className={cn(
        'group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1.5 border-t-2 border-current py-5 md:gap-x-10 md:py-6',
        vorn != null && 'md:grid-cols-[minmax(6rem,2fr)_minmax(0,8fr)_auto]',
        href && 'transition-colors duration-(--dauer-rueckmeldung) hover:bg-sand',
        className,
      )}
    >
      {vorn != null ? <div className="zeit text-20 leading-tight max-md:col-start-1 md:self-start md:pt-1 md:text-24">{vorn}</div> : null}
      <div className="flex min-w-0 flex-col gap-1.5 max-md:col-start-1">
        <H className={cn('leading-tight font-bold text-balance', gross ? 'text-display-2' : 'text-24 md:text-30')}>
          {href ? (
            extern ? (
              <a href={href} lang={titelLang} className={linkKlasse}>
                {titel}
              </a>
            ) : (
              <NextLink data-titelwort href={href} lang={titelLang} prefetch={false} className={linkKlasse}>
                {titel}
              </NextLink>
            )
          ) : (
            <span lang={titelLang}>{titel}</span>
          )}
          {zusatz ? <span className="block font-medium text-tinte-3">{zusatz}</span> : null}
        </H>
        {text ? (
          <p lang={textLang} className="max-w-text text-18 text-pretty text-tinte-2">
            {text}
          </p>
        ) : null}
        {angaben ? <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-16">{angaben}</div> : null}
      </div>
      {fliese ? (
        <div className="relative size-18 overflow-hidden rounded-md max-md:col-start-2 max-md:row-span-2 max-md:row-start-1 md:h-24 md:w-36">
          <Fliese
            kennung={fliese.kennung}
            ton={fliese.ton}
            className="size-full motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:scale-115"
          />
        </div>
      ) : rechts != null ? (
        <div className="max-md:col-start-2 max-md:row-start-1">{rechts}</div>
      ) : href ? (
        <span
          aria-hidden
          className="flex size-11 items-center justify-center rounded-pill border-2 border-current motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-1 max-md:col-start-2 max-md:row-start-1"
        >
          {extern ? <ExternalLink className="size-5" /> : <ArrowRight className="size-5" />}
        </span>
      ) : null}
    </li>
  );
}
