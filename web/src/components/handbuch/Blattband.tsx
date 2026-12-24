'use client';

import '@/app/gestaltung/handbuch.css';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { ORTE_VERWALTUNG, type Orte, ortZu } from '@/lib/handbuch/orte';
import { setzeBlatt, useBlattstand } from './blattstand';

/**
 * Das Stoffband im Seitenkopf: Ein Zug holt das Blatt mit dem Kapitel zu dieser Seite heraus, der nächste legt es zurück. Ohne
 * JavaScript führt es in den Band im Regal. `orte` nennt zu jeder Seite ihr Kapitel; „Mein Bereich“ reicht die des Kontos hinein.
 */
export function Blattband({ orte = ORTE_VERWALTUNG, regal, text }: { orte?: Orte; regal: string; text: string }) {
  const { offen } = useBlattstand();
  const pfad = usePathname();
  const stelle = ortZu(orte, pfad);
  // Im Regal liegt das Handbuch schon offen da
  if (!stelle || pfad.startsWith(regal)) return null;
  return (
    <span className="hb-aufhaenger print:hidden">
      <NextLink
        href={`${regal}/${stelle.band}#${stelle.anker}`}
        prefetch={false}
        role="button"
        data-hilfeband=""
        aria-expanded={offen}
        aria-controls="hilfeblatt"
        onClick={(e) => {
          // Mit gedrückter Taste öffnet der Link wie immer ein neues Fenster
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          setzeBlatt({ offen: !offen, hoehe: 'halb' });
        }}
        onKeyDown={(e) => {
          if (e.key !== ' ') return;
          e.preventDefault();
          setzeBlatt({ offen: !offen, hoehe: 'halb' });
        }}
        className="hb-stoffband"
      >
        <span>{text}</span>
      </NextLink>
    </span>
  );
}
