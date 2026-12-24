import '@/app/gestaltung/dienstwand.css';
import '@/app/gestaltung/tafeldecken.css';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import type { Speise } from '@/lib/ehrenamt/symbole';
import { zeitspanne } from '@/lib/i18n/format';
import type { TafelEinzeln } from '@/server/queries/verwaltung/ehrenamt';

const tagLang = new Intl.DateTimeFormat('de-DE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Berlin',
});

/**
 * Tischliste zum Aushängen (nur im Druck, ein Blatt A4): je Speise so viele Zeilen wie Teller, je freiem Teller eine Linie zum
 * Eintragen. Sie hängt offen aus, deshalb steht bei vergebenen „vergeben“ und nie ein Name (wie `Dienstblatt`). Ab einem langen
 * Tisch stehen drei Spalten da, und die Zeilen rücken zusammen, bis alles auf das eine Blatt passt.
 */
export async function Tischliste({ tafel, worte }: { tafel: TafelEinzeln; worte: Record<Speise, string> }) {
  const [t, te] = await Promise.all([getTranslations('verwaltung.tafel.blatt'), getTranslations('verwaltung.ehrenamt.blatt')]);
  const zeilen = tafel.gedecke.reduce((n, g) => n + g.teller, 0);
  return (
    <div className="dienst-blatt">
      <p className="font-display text-48 leading-none font-bold">{t('titel')}</p>
      <p className="mt-3 text-24 leading-tight font-bold">{tafel.termin.titel.de}</p>
      <p className="mt-1 text-18">
        {tagLang.format(tafel.beginn)}
        {tafel.termin.ganztaegig ? null : `, ${zeitspanne(tafel.beginn, tafel.bis, 'de')}`}
      </p>
      {tafel.hinweis ? <p className="mt-2 text-18">{tafel.hinweis.de}</p> : null}
      <div className="deck-blatt" style={{ '--spalten': zeilen > 36 ? 3 : 2 } as CSSProperties} data-dicht={zeilen > 60 || undefined}>
        {tafel.gedecke.map((g) => (
          <div key={g.id} className="deck-blatt-speise">
            <p className="text-20 leading-tight font-bold">{worte[g.speise]}</p>
            {Array.from({ length: g.teller }, (_, i) => (
              <span key={i} className="dienst-blatt-platz">
                <span className="w-7 tabular-nums">{i + 1}.</span>
                {i < g.zusagen + g.ohneKonto ? <span>{te('vergeben')}</span> : null}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p className="border-t-2 border-tinte pt-3 text-16 font-bold">{te('fuss')}</p>
    </div>
  );
}
