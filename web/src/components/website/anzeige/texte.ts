import 'server-only';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import type { AnzeigeTexte } from './AnzeigeLive';

const SCHLUESSEL = [
  'ort',
  'schliessen',
  'aktuell',
  'naechstes',
  'ueberschrift',
  'aktuelleZeit',
  'naechsteZeit',
  'restzeit',
  'morgen',
  'hinweis',
  'berechnet',
  'offline',
  'berichtigt',
  'einheitStd',
  'einheitMin',
  'folien',
  'iqama',
  'ruheTitel',
  'ruheText',
  'freitagTitel',
  'freitagText',
  'versQuelle',
  'hadithQuelle',
  'uebersetzung',
  'jetzt',
  'heute',
  'tagMorgen',
  'ganztaegig',
  'heuteListe',
  'woche',
  'naechsteTage',
  'weitere',
  'tageBis',
  'abend',
  'codeTitel',
  'codeText',
] as const;

/** Texte der Anzeige als einfache Werte: Platzhalter `{…}` füllt die Ansicht selbst, der Browser braucht kein next-intl. */
export async function anzeigeTexte(locale: Locale): Promise<AnzeigeTexte> {
  const [t, tk] = await Promise.all([
    getTranslations({ locale, namespace: 'anzeige' }),
    getTranslations({ locale, namespace: 'kalender' }),
  ]);
  return {
    ...(Object.fromEntries(SCHLUESSEL.map((k) => [k, t.raw(k) as string])) as Record<(typeof SCHLUESSEL)[number], string>),
    namen: t.raw('namen') as AnzeigeTexte['namen'],
    arabisch: t.raw('arabisch') as AnzeigeTexte['arabisch'],
    besondereTage: tk.raw('tage') as AnzeigeTexte['besondereTage'],
    vorlaeufig: tk.raw('vorlaeufig') as string,
  };
}
