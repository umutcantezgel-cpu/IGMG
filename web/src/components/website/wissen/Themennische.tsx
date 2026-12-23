import '@/app/gestaltung/themen.css';
import { Check } from 'lucide-react';
import { Link } from '@/i18n/link';
import { klassen } from '@/lib/klassen';
import { EntwurfMarke } from './EntwurfMarke';
import { ThemaFliese } from './ThemaFliese';
import type { ThemaAnzeige } from './typen';

/**
 * Regal der Themenwand (ADR 0055, Welle 13): je Thema ein Bogen mit seinem Ding, das Brett, darunter der Name und gegebenenfalls
 * „Entwurf“. Jede Nische ist der Weg zu ihrem Thema, auf der Übersicht wie am Ende einer Themenseite. Mit `flug` nimmt der Seitenwechsel
 * sie mit: Sie wächst an ihren Platz in der Wand des Themas (`Nischenwand`, wissen.css). Server-Komponente ohne Client-Code (K-12).
 */
export function Themenregal({
  themen,
  titelId,
  aktuell,
  flug,
}: {
  themen: ThemaAnzeige[];
  titelId: string;
  aktuell?: string;
  flug?: boolean;
}) {
  return (
    <ul aria-labelledby={titelId} className="themenwand-regal">
      {themen.map((th) => {
        const an = th.schluessel === aktuell;
        return (
          <li key={th.schluessel} className="contents">
            <Link
              href={{ pathname: '/islamisches-wissen/[thema]', params: { thema: th.schluessel } }}
              aria-current={an ? 'page' : undefined}
              data-morph-karte={flug ? 'nische' : undefined}
              className="themennische druck"
            >
              <span aria-hidden data-morph={flug ? th.schluessel : undefined} className="themennische-laibung bogenform">
                <ThemaFliese slug={th.schluessel} />
              </span>
              <span aria-hidden className="themennische-brett" />
              <span className="themennische-name">
                <span lang={th.label.lang} className={klassen(an && 'themennische-an')}>
                  {th.label.text}
                  {an ? <Check aria-hidden className="ms-1.5 inline size-5 align-[-0.15em]" strokeWidth={3} /> : null}
                </span>{' '}
                {th.marke ? <EntwurfMarke text={th.marke} /> : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
