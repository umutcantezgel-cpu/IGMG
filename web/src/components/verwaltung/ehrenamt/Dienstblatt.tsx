import '@/app/gestaltung/dienstwand.css';
import { getTranslations } from 'next-intl/server';
import { gruppiere } from '@/lib/ehrenamt/wochen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { datumOhneWochentag, zeitspanne } from '@/lib/i18n/format';
import type { DienstZeile } from '@/server/queries/verwaltung/ehrenamt';

const wochentagLang = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Berlin' });

/**
 * Aushang der Dienste (nur im Druck): je Tag Uhrzeit und Dienst, je freiem Platz eine Linie zum Eintragen. Die Liste hängt offen an
 * der Wand, deshalb steht bei belegten Plätzen „vergeben“ und nie ein Name.
 */
export async function Dienstblatt({ dienste, von, bis }: { dienste: readonly DienstZeile[]; von: Date; bis: Date }) {
  const t = await getTranslations('verwaltung.ehrenamt.blatt');
  const tage = gruppiere(dienste, (d) => berlinerDatum(d.beginn));
  return (
    <div className="dienst-blatt">
      <p className="font-display text-48 leading-none font-bold">{t('titel')}</p>
      <p className="mt-2 mb-5 text-18">{t('zeitraum', { von: datumOhneWochentag(von, 'de'), bis: datumOhneWochentag(bis, 'de') })}</p>
      {tage.length ? null : <p className="text-18">{t('leer')}</p>}
      {tage.map(([tag, liste]) => (
        <div key={tag} className="dienst-blatt-tag">
          <p className="mb-2 text-20 font-bold">{wochentagLang.format(liste[0].beginn)}</p>
          {liste.map((d) => (
            <div key={d.id} className="dienst-blatt-dienst">
              <span className="text-16 tabular-nums">{zeitspanne(d.beginn, d.ende, 'de')}</span>
              <span className="text-18 leading-tight font-bold">{d.titel}</span>
              <div className="dienst-blatt-plaetze">
                {Array.from({ length: d.plaetze }, (_, i) => (
                  <span key={i} className="dienst-blatt-platz">
                    <span className="w-6 tabular-nums">{i + 1}.</span>
                    {i < d.belegt ? <span>{t('vergeben')}</span> : null}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
      <p className="border-t-2 border-tinte pt-3 text-16 font-bold">{t('fuss')}</p>
    </div>
  );
}
