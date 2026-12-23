import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/link';
import { EntwurfMarke } from './EntwurfMarke';
import { ThemaFliese } from './ThemaFliese';
import { THEMENNISCHE, Themennische } from './Themennische';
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
 * Alle Themen am Ende der Themenseite (Blatt S14, ADR 0055): dieselbe Nischenwand wie auf der Übersicht, hier als Links, weil jedes
 * Thema eine eigene Adresse hat. Das aktuelle Thema trägt `aria-current`, Licht und Häkchen; daneben der Weg zur Übersicht.
 * Themen „zur Prüfung“ tragen die Marke „Entwurf“ (ADR 0047). Server-Komponente ohne Client-Code (K-12).
 */
export function ThemaNavigation({ titel, uebersicht, themen, aktuell }: ThemaNavigationProps) {
  return (
    <section aria-labelledby="thema-themen" className="themenwand bg-gruen-950 text-weiss">
      <div className="themenwand-kopf">
        <h2 id="thema-themen" className="themenwand-titel">
          {titel}
        </h2>
        <Link
          href="/islamisches-wissen"
          className="inline-flex min-h-14 druck items-center gap-3 rounded-pill border-2 border-weiss px-7 text-20 font-bold text-weiss no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
        >
          {uebersicht}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </div>
      <ul aria-labelledby="thema-themen" className="themenwand-regal">
        {themen.map((th) => {
          const ist = th.schluessel === aktuell.schluessel;
          return (
            <li key={th.schluessel} className="contents">
              <Link
                href={{ pathname: '/islamisches-wissen/[thema]', params: { thema: th.schluessel } }}
                aria-current={ist ? 'page' : undefined}
                className={THEMENNISCHE}
              >
                <Themennische
                  bild={<ThemaFliese slug={th.schluessel} />}
                  label={th.label}
                  marke={th.marke ? <EntwurfMarke text={th.marke} /> : null}
                  an={ist}
                />
              </Link>
            </li>
          );
        })}
      </ul>
      <span aria-hidden className="wisch-schnur" />
    </section>
  );
}
