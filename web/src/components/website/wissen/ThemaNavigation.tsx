import '@/app/gestaltung/themen.css';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/link';
import { Themenregal, Vorbereitung } from './Themennische';
import type { ThemaAnzeige } from './typen';

export type ThemaNavigationProps = {
  /** Überschrift „Entdecken Sie diese Themen“. */
  titel: string;
  /** Link zur Übersicht aller Themen, „Islamisches Wissen“ */
  uebersicht: string;
  /** „In Vorbereitung:“ */
  vorbereitung: string;
  /** Alle sichtbaren Themen in Sortierreihenfolge. */
  themen: ThemaAnzeige[];
  /** Das Thema dieser Seite. */
  aktuell: ThemaAnzeige;
};

/**
 * Alle Themen am Ende einer Themenseite mit Text (Blatt S14, ADR 0055): dieselbe Wand wie auf der Übersicht. Das aktuelle Thema trägt `aria-current`, Licht und Häkchen; daneben der Weg zur Übersicht.
 * Themen „zur Prüfung“ tragen die Marke „Entwurf“ (ADR 0047). Server-Komponente ohne Client-Code (K-12).
 */
export function ThemaNavigation({ titel, uebersicht, vorbereitung, themen, aktuell }: ThemaNavigationProps) {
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
      <Themenregal themen={themen.filter((th) => th.fertig)} titelId="thema-themen" aktuell={aktuell.schluessel} />
      <span aria-hidden className="wisch-schnur" />
      <Vorbereitung titel={vorbereitung} themen={themen.filter((th) => !th.fertig)} />
    </section>
  );
}
