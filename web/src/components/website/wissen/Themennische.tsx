import '@/app/gestaltung/themen.css';
import { Check, ChevronDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Link } from '@/i18n/link';
import { klassen } from '@/lib/klassen';
import { EntwurfMarke } from './EntwurfMarke';
import { ThemaFliese } from './ThemaFliese';
import type { ThemaAnzeige } from './typen';

/** Bis so viele Nischen stehen in einer Reihe, danach in zweien */
const EINE_REIHE = 6;

/**
 * Regal der Themenwand (ADR 0055, Welle 13): je Thema ein Bogen mit seinem Ding, das Brett, darunter der Name und gegebenenfalls
 * „Entwurf“. Jede Nische ist der Weg zu ihrem Thema, auf der Übersicht wie am Ende einer Themenseite. Mit `flug` nimmt der Seitenwechsel
 * sie mit: Sie wächst an ihren Platz in der Wand des Themas (`Nischenwand`, wissen.css). An der Wand stehen nur Themen mit Text (Welle 21),
 * die übrigen nennt darunter `Vorbereitung`. Server-Komponente ohne Client-Code (K-12).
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
  const reihen = themen.length > EINE_REIHE ? 2 : 1;
  const spalten = Math.max(5, Math.ceil(themen.length / reihen));
  return (
    <ul
      aria-labelledby={titelId}
      data-reihen={reihen}
      className="themenwand-regal"
      style={{ '--reihen': reihen, '--spalten': spalten } as CSSProperties}
    >
      {themen.map((th, i) => {
        const an = th.schluessel === aktuell;
        return (
          <li key={th.schluessel} className="contents">
            <Link
              href={{ pathname: '/islamisches-wissen/[thema]', params: { thema: th.schluessel } }}
              aria-current={an ? 'page' : undefined}
              data-morph-karte={flug ? 'nische' : undefined}
              className="themennische druck"
              style={{ '--spalte': i % spalten } as CSSProperties}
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

/**
 * Themen, deren Text noch fehlt: eine Zeile unter der Wand mit ihrer Zahl (Welle 25). Wer neugierig ist, klappt sie auf und findet dort
 * die Wege zu jedem Thema; die Seite zeigt zuerst, was da ist.
 */
export async function Vorbereitung({ themen }: { themen: ThemaAnzeige[] }) {
  if (!themen.length) return null;
  const t = await getTranslations('wissen');
  return (
    <details className="themenwand-spaeter">
      <summary>
        <span id="themen-spaeter">{t('themen.weitere', { zahl: themen.length })}</span>
        <ChevronDown aria-hidden className="themenwand-spaeter-pfeil" strokeWidth={2.25} />
      </summary>
      <ul aria-labelledby="themen-spaeter">
        {themen.map((th) => (
          <li key={th.schluessel}>
            <Link href={{ pathname: '/islamisches-wissen/[thema]', params: { thema: th.schluessel } }} lang={th.label.lang}>
              {th.label.text}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
