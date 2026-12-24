import '@/app/gestaltung/formular.css';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Titeltext } from '../Titeltext';

/**
 * Kopf der Formularseiten (Musterkatalog 11, „Zeile“): Titel und ein Satz auf der Farbe des Seitenkopfs, ohne Himmel und
 * ohne Muster – neben Feldern bleibt es ruhig. `oben` steht in der Zeile der Kennung (Rückweg), `weiter` unter dem Satz.
 * `zierde` (`Zierden.tsx`): ab md rechts ein einzelner Gegenstand, der auf der Unterkante des Kopfs steht; am Telefon unter dem Satz,
 * rechts. `darunter`: was über die Unterkante auf das Blatt ragt (der Reihenteppich); der Kopf endet dann hinter ihm.
 */
export function FormularKopf({
  titel,
  untertitel,
  kennung,
  oben,
  weiter,
  zierde,
  zierdeAbMd = false,
  darunter,
}: {
  titel: string;
  /** ein Satz; ein Baustein, wenn er sich ändern kann (`Klassenkopf`) */
  untertitel?: ReactNode;
  kennung?: string;
  oben?: ReactNode;
  weiter?: ReactNode;
  zierde?: ReactNode;
  /** am Telefon ohne Gegenstand: Der Kopf bleibt kurz, weil das Formular selbst einen trägt */
  zierdeAbMd?: boolean;
  darunter?: ReactNode;
}) {
  return (
    <div className={cn('text-licht-text', darunter ? 'kopf-ueber-kante' : 'bg-licht-1')}>
      <div className={cn('relative mx-auto max-w-(--container-inhalt) px-4 pt-4 md:px-8 md:pt-6', darunter ? 'pb-6' : 'pb-8 md:pb-12')}>
        {kennung || oben ? (
          <div className="flex flex-wrap items-center justify-between gap-x-8">
            {kennung ? <p className="text-18 font-bold text-licht-text-2">{kennung}</p> : null}
            {oben ? <div className="max-md:order-first max-md:w-full">{oben}</div> : null}
          </div>
        ) : null}
        <div
          className={cn(
            'flex flex-col gap-3 pt-1',
            /[ÖÜĞİ]/.test(titel) && 'md:pt-3',
            zierde && 'md:min-h-44 md:pr-72 lg:pr-88',
            darunter && 'xl:flex-row xl:items-end xl:gap-12 xl:*:flex-1 xl:*:first:w-[11.8em] xl:*:first:flex-none xl:*:last:pb-1',
          )}
        >
          <h1 className="text-display-1 font-bold text-balance">
            <Titeltext>{titel}</Titeltext>
          </h1>
          {typeof untertitel === 'string' ? (
            <p className="max-w-text text-20 leading-einleitung text-pretty text-licht-text-2">{untertitel}</p>
          ) : (
            untertitel
          )}
          {weiter ? <div className="pt-3">{weiter}</div> : null}
        </div>
        {zierde ? (
          <div
            className={cn(
              'w-60 md:absolute md:right-8 md:-bottom-6 lg:w-72',
              zierdeAbMd ? 'max-md:hidden' : 'max-md:-mt-1 max-md:-mb-12 max-md:ml-auto max-md:w-36',
            )}
          >
            {zierde}
          </div>
        ) : null}
      </div>
      {darunter}
    </div>
  );
}

/** Rückweg im Formularkopf: in den Farben des Tageslichts, 48 px hoch */
export const RUECKWEG =
  'inline-flex min-h-12 items-center gap-2 text-18 font-bold text-licht-text underline decoration-2 underline-offset-6 outline-licht-text hover:text-licht-text-2';

/**
 * Blatt unter dem Kopf: links, worum es geht (`links`), rechts das Formular in einer Spalte. Am Telefon untereinander,
 * erst die Erklärung, dann die Felder. Ohne `danach` bleibt die Erklärung ab lg beim Ausfüllen stehen. `danach` steht breit unter der Erklärung, am Telefon nach dem Formular.
 */
export function Formularblatt({ links, danach, children }: { links: ReactNode; danach?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-12 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:grid-rows-[auto_1fr]">
      <div className={cn('flex min-w-0 flex-col gap-5', !danach && 'lg:sticky lg:top-10 lg:row-span-2 lg:self-start')}>{links}</div>
      <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">{children}</div>
      {danach ? <div className="min-w-0 max-lg:pt-8 lg:col-start-1 lg:row-start-2">{danach}</div> : null}
    </div>
  );
}
