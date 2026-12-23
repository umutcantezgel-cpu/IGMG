import type { CSSProperties } from 'react';
import type { WegStation } from '@/components/website/elifbe/Weg';
import { BUCHSTABEN, buchstabeFuer, formen, zeichen } from '@/lib/elifbe/alphabet';
import { STATIONEN } from '@/lib/elifbe/lektionen';
import { silbeFuer } from '@/lib/elifbe/silben';
import { mitteStil } from './lage';

type Uebersetzer = (schluessel: string, werte?: Record<string, string | number>) => string;

/** Kasra steht unter dem Buchstaben, die übrigen Zeichen darüber: nur Kasra und der bloße Buchstabe rücken im Stern höher. */
const HOEHER: CSSProperties = { translate: '0 -0.2em' };

/** Beispielbuchstabe in den Sternen des Wegs: Be trägt jedes Lesezeichen und zeigt jede Form. */
const BEISPIEL = 'be';

/** Stationen des Elifbe-Wegs mit Texten (Namensraum `elifbe`), Zeichen und Zielen. */
export function elifbeStationen(t: Uebersetzer): WegStation[] {
  const be = buchstabeFuer(BEISPIEL);
  if (!be) return [];
  return STATIONEN.map((s, i): WegStation => {
    const kennung = t('weg.station', { nr: i + 1 });
    switch (s.art) {
      case 'buchstaben':
        return {
          kennung,
          titel: t('weg.buchstabenTitel'),
          text: t('weg.buchstabenText'),
          ziel: '/elifbe/buchstaben',
          zeichen: zeichen(be),
          lage: HOEHER,
        };
      case 'formen':
        return {
          kennung,
          titel: t('weg.formenTitel'),
          text: t('weg.formenText'),
          ziel: { pathname: '/elifbe/buchstaben', hash: 'formen' },
          zeichen: formen(be).anfang,
          lage: HOEHER,
        };
      case 'lektion': {
        const art = s.lektion.arten[0];
        return {
          kennung,
          titel: t(`lektionen.${s.lektion.schluessel}.titel`),
          text: t(`lektionen.${s.lektion.schluessel}.kurz`),
          ziel: { pathname: '/elifbe/lektion/[lektion]', params: { lektion: s.lektion.slug } },
          zeichen: (art && silbeFuer(BEISPIEL, art)?.text) ?? zeichen(be),
          lage: art === 'kasra' ? HOEHER : undefined,
        };
      }
      case 'ueben':
        return {
          kennung,
          titel: t('weg.uebenTitel'),
          text: t('weg.uebenText'),
          ziel: '/elifbe/ueben',
          zeichen: zeichen(BUCHSTABEN[0] ?? be),
          lage: mitteStil((BUCHSTABEN[0] ?? be).slug),
        };
    }
  });
}
