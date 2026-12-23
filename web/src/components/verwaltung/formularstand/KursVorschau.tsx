'use client';

import { useTranslations } from 'next-intl';
import { angabe, ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { zerlegeKurszeiten } from '@/lib/kurse/zeiten';
import type { BildWahl } from '@/server/queries/verwaltung/medien';
import { useFormwerte, type Feldwerte, type Formstand } from './useFormstand';
import { Vorschaubild } from './Vorschaubild';

/** Der Kurs als Kursbuch wie auf der Website (`CourseCard`): Einband, Lesezeichen, Tage und Uhrzeit groß, darunter die Inhalte. */
export function KursVorschau({
  formstand,
  anfang,
  verfuegbarkeit,
  bilder,
}: {
  formstand: Formstand;
  anfang: Feldwerte;
  verfuegbarkeit: { wert: string; label: string }[];
  bilder: BildWahl[];
}) {
  const t = useTranslations('verwaltung.editor.stand');
  const w = useFormwerte(formstand, anfang);
  const zeiten = angabe(w.zeitenDe);
  const zielgruppe = angabe(w.zielgruppeDe);
  const beschreibung = ohnePlatzhalter(w.beschreibungDe);
  const inhalte = (w.inhalteDe ?? '')
    .split('\n')
    .map((zeile) => zeile.trim())
    .filter((zeile) => zeile && angabe(zeile));
  const bild = bilder.find((b) => b.id === w.bildId);
  return (
    <div className="kursheft">
      <span aria-hidden className="kursheft-band" />
      <div className="kursheft-seite">
        <p className="pr-12 text-16 font-bold text-gruen-700">{verfuegbarkeit.find((v) => v.wert === w.verfuegbarkeit)?.label}</p>
        <p className="font-display text-30 leading-tight font-bold text-balance break-words hyphens-auto">
          {w.titelDe?.trim() || <span className="text-tinte-2">{t('titelFehlt')}</span>}
        </p>
        {zielgruppe ? <p className="font-display text-20 leading-tight font-bold text-gruen-700">{zielgruppe}</p> : null}
        {zeiten ? (
          <p className="@container flex flex-col gap-1 border-y-2 border-tinte py-3">
            {zerlegeKurszeiten(zeiten).map((teil, i) =>
              teil.gross ? (
                <span key={i} className="flex items-baseline gap-x-2 whitespace-nowrap">
                  <span className="zeit text-[length:14cqi] leading-none">{teil.text}</span>
                  {teil.uhr ? <span className="font-display text-16 font-bold">{teil.uhr}</span> : null}
                </span>
              ) : (
                <span key={i} className="font-display text-20 leading-tight font-bold">
                  {teil.text}
                </span>
              ),
            )}
          </p>
        ) : null}
        {beschreibung ? <p className="line-clamp-5 text-16 text-pretty text-tinte-2">{beschreibung}</p> : null}
        {inhalte.length ? (
          <ul className="flex flex-col text-16">
            {inhalte.slice(0, 5).map((zeile, i) => (
              <li key={i} className="border-t border-linie py-1.5">
                {zeile}
              </li>
            ))}
          </ul>
        ) : null}
        {bild ? (
          <div aria-hidden className="relative aspect-3/2 overflow-clip rounded-md">
            <Vorschaubild bild={bild}>{null}</Vorschaubild>
          </div>
        ) : null}
      </div>
    </div>
  );
}
