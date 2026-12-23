import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Abschnitt einer Seite in „Mein Bereich“: kräftiger Strich, Überschrift (h2) mit Symbol, Einleitung und Inhalt – ohne Rahmen.
 * `marke` (Glasur): Registerblatt der Konto-Einstellungen – farbige Griffmarke, am Tablet hochkant und ab xl Überschrift links
 * neben dem Inhalt.
 */
export function Abschnitt({
  id,
  Icon,
  titel,
  text,
  rechts,
  children,
  ton = 'normal',
  marke,
}: {
  id: string;
  Icon: LucideIcon;
  titel: string;
  text?: ReactNode;
  rechts?: ReactNode;
  children?: ReactNode;
  ton?: 'normal' | 'warnung';
  marke?: string;
}) {
  if (marke)
    return (
      <section
        id={id}
        aria-labelledby={`${id}-titel`}
        className="grid scroll-mt-6 gap-x-12 gap-y-6 border-t-2 border-tinte pb-4 md:max-lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:max-lg:gap-x-8 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
      >
        <div className="self-start xl:sticky xl:top-6">
          <span aria-hidden className={`mb-4 grid h-12 w-16 place-items-center rounded-b-lg ${marke}`}>
            <Icon className="size-6" />
          </span>
          <h2 id={`${id}-titel`} className="text-30 font-bold text-balance hyphens-auto md:max-lg:text-24">
            {titel}
          </h2>
          {text ? <div className="mt-3 max-w-text text-18 text-pretty text-tinte-2">{text}</div> : null}
          {rechts ? <div className="mt-4">{rechts}</div> : null}
        </div>
        {children ? <div className="min-w-0 md:max-lg:pt-6 xl:pt-6">{children}</div> : null}
      </section>
    );
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titel`}
      className={
        ton === 'warnung'
          ? 'scroll-mt-6 border-t-2 border-warnung bg-warnung-toenung p-5 md:p-7'
          : 'scroll-mt-6 border-t-2 border-tinte pt-5'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${id}-titel`} className="flex min-w-0 items-center gap-3 text-30 font-bold text-balance">
          <Icon aria-hidden className="size-7 shrink-0 max-md:hidden" />
          {titel}
        </h2>
        {rechts}
      </div>
      {text ? <div className="mt-3 max-w-text text-pretty text-tinte-2">{text}</div> : null}
      {children ? <div className="mt-5">{children}</div> : null}
    </section>
  );
}

/** Kleines Statusschild (aktiv/inaktiv). */
export function Status({ an, text }: { an: boolean; text: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-16 font-bold ${an ? 'bg-gruen-50 text-gruen-800' : 'bg-sand text-tinte-2'}`}
    >
      <span aria-hidden className={`size-2 rounded-pill ${an ? 'bg-gruen-700' : 'bg-rand'}`} />
      {text}
    </span>
  );
}
