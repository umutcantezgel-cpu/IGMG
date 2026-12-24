import type { Locale } from '@/i18n/routing';
import { wocheAb } from '@/lib/ehrenamt/wochen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { datumText, localeFuer } from '@/lib/lernen/ansicht';
import { tagPlus } from '@/lib/lernen/termine';

/** Wie Dienstwand und Tafel einen Tag und eine Woche nennen: in der Nähe „Morgen, 25. Dezember“ und „Diese Woche“, sonst das Datum */
export function tagesworte(jetzt: Date, sprache: Locale) {
  const gebiet = localeFuer(sprache);
  const heute = berlinerDatum(jetzt);
  const gross = (s: string) => s.charAt(0).toLocaleUpperCase(gebiet) + s.slice(1);
  const relativ = new Intl.RelativeTimeFormat(gebiet, { numeric: 'auto' });
  const spanne = new Intl.DateTimeFormat(gebiet, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const mittag = (d: string) => new Date(`${d}T12:00:00Z`);
  return {
    heute,
    woche(montag: string) {
      const n = Math.max(0, wocheAb(heute, montag));
      return n < 2 ? gross(relativ.format(n, 'week')) : spanne.formatRange(mittag(montag), mittag(tagPlus(montag, 6)));
    },
    tag(d: string) {
      const nah = [heute, tagPlus(heute, 1)].indexOf(d);
      return nah < 0 ? datumText(d, sprache, 'tag') : `${gross(relativ.format(nah, 'day'))}, ${spanne.format(mittag(d))}`;
    },
  };
}
