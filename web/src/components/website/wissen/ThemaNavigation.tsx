import { ArrowRight, Check } from 'lucide-react';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';
import { EntwurfMarke } from './EntwurfMarke';
import { ThemaFliese } from './ThemaFliese';
import type { ThemaAnzeige } from './typen';

export type ThemaNavigationProps = {
  /** Überschrift „Entdecken Sie diese Themen“. */
  titel: string;
  /** Link zur Übersicht aller Themen, „Islamisches Wissen“ */
  uebersicht: string;
  /** Alle sichtbaren Themen in Sortierreihenfolge. */
  themen: ThemaAnzeige[];
  /** Das Thema dieser Seite. */
  aktuell: ThemaAnzeige;
};

/**
 * Themenleiste der Themenseite (Blatt S14, ADR 0055): alle Themen als große Zeilen auf Tiefgrün, jedes mit seiner Fliese. Auf der Themenseite hat
 * jedes Thema eine eigene Adresse, deshalb Links. Das aktuelle Thema trägt aria-current, Goldfläche und Häkchen; daneben
 * der Weg zur Übersicht. Themen „zur Prüfung“ tragen die Marke „Entwurf“ (ADR 0047). Server-Komponente ohne
 * Client-Code (K-12).
 */
export function ThemaNavigation({ titel, uebersicht, themen, aktuell }: ThemaNavigationProps) {
  return (
    <section aria-labelledby="thema-themen" className="bg-gruen-950 text-weiss">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-6 px-4 py-abschnitt md:gap-10 md:px-8">
        <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <h2 id="thema-themen" className="text-display-2 font-bold text-balance">
            {titel}
          </h2>
          <Link
            href="/islamisches-wissen"
            className="inline-flex min-h-14 druck items-center gap-3 self-end justify-self-start rounded-pill border-2 border-weiss px-7 text-20 font-bold text-weiss no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte lg:justify-self-end"
          >
            {uebersicht}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
        <ul aria-labelledby="thema-themen" className="grid grid-cols-2 gap-x-3 max-md:-mx-2 md:gap-x-12">
          {themen.map((th) => {
            const ist = th.schluessel === aktuell.schluessel;
            return (
              <li key={th.schluessel} className={cn('flex border-t-2 border-weiss/30', th.marke && 'max-md:col-span-2')}>
                <Link
                  href={{ pathname: '/islamisches-wissen/[thema]', params: { thema: th.schluessel } }}
                  aria-current={ist ? 'page' : undefined}
                  className={cn(
                    'relative flex min-h-14 w-full flex-1 items-stretch justify-between gap-2 font-display text-18 leading-tight font-bold no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) md:min-h-18 md:gap-5 md:pe-4 md:text-24',
                    ist ? 'bg-gold text-tinte hover:text-tinte' : 'text-weiss hover:bg-weiss hover:text-tinte',
                  )}
                >
                  <ThemaFliese slug={th.schluessel} ausschnitt={220} className="w-10 md:w-18" />
                  <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-2">
                    <span lang={th.label.lang}>{th.label.text}</span> {th.marke ? <EntwurfMarke text={th.marke} /> : null}
                  </span>
                  {ist ? (
                    <Check
                      aria-hidden
                      className="size-7 shrink-0 self-center max-md:absolute max-md:inset-y-0 max-md:start-0 max-md:h-full max-md:w-10 max-md:bg-gold max-md:p-2"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
