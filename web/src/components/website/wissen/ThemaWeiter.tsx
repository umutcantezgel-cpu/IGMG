import type { Ziel } from '@/i18n/navigation';
import type { WeiterZiel } from '../WeiterMit';
import { TUERZIELE } from '../weiter/ziele';
import { einbandFuerThema } from './themenwege';
import type { ThemaAnzeige } from './typen';

/**
 * Wohin das Buch am Ende einer Themenseite führt (Welle 20): zum nächsten Thema, nach dem letzten zur Übersicht. Ohne diese Angabe
 * folgte es dem Menü, und jedes Thema endete beim Tesbih. Das vorige Thema steht oben an der Wand (`Nischenwand`).
 */
export function themaWeiter(
  themen: ThemaAnzeige[],
  aktuell: string,
  adresse: (ziel: Ziel) => string,
  texte: { naechster: string; uebersicht: string; themen: string },
): WeiterZiel {
  const hier = themen.findIndex((th) => th.schluessel === aktuell);
  const naechster = hier < 0 ? undefined : themen[hier + 1];
  if (!naechster)
    return {
      label: texte.uebersicht,
      beschreibung: texte.themen,
      href: adresse('/islamisches-wissen'),
      einband: TUERZIELE['islamisches-wissen'],
    };
  return {
    label: naechster.label.text,
    lang: naechster.label.lang,
    beschreibung: texte.naechster,
    href: adresse({ pathname: '/islamisches-wissen/[thema]', params: { thema: naechster.schluessel } }),
    rel: 'next',
    einband: einbandFuerThema(naechster.schluessel),
  };
}
