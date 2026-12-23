'use client';

import { useTranslations } from 'next-intl';
import { terminTon } from '@/components/verwaltung/schaufenster/BeitragsTitel';
import { dingFuerTermin } from '@/components/website/veranstaltungen/bildwahl';
import { Dingbild } from '@/components/website/ornament/Dinge';
import { Fliese } from '@/components/website/ornament/Fliese';
import { angabe, ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import type { BildWahl } from '@/server/queries/verwaltung/medien';
import { useFormwerte, type Feldwerte, type Formstand } from './useFormstand';
import { Vorschaubild } from './Vorschaubild';

const teil = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', ...o }).format(d);

/** Der Termin als Kalenderblatt wie im `TerminFenster` der Liste; gezeigt wird das nächste Vorkommen. */
export function TerminVorschau({
  formstand,
  anfang,
  naechster,
  ganztaegig,
  organisationen,
  bilder,
}: {
  formstand: Formstand;
  anfang: Feldwerte;
  /** Nächstes Vorkommen aus der Terminregel; `null`, solange Datum oder Regel nicht stimmen */
  naechster: Date | null;
  /** „Ganztägig“ oder `null`, wenn der Termin eine Uhrzeit hat */
  ganztaegig: string | null;
  organisationen: { wert: string; label: string }[];
  bilder: BildWahl[];
}) {
  const t = useTranslations('verwaltung.editor.stand');
  const w = useFormwerte(formstand, anfang);
  const org = w.organisation && /^(at|kt|gt|kgt)$/.test(w.organisation) ? (w.organisation as 'at' | 'kt' | 'gt' | 'kgt') : null;
  const ding = dingFuerTermin({ titel: w.titelDe ?? '', kategorie: w.kategorie ?? '' });
  const kurz = ohnePlatzhalter(w.kurztextDe);
  const ort = angabe(w.ortDe);
  const zeit = ganztaegig ?? (w.endeZeit ? `${w.beginnZeit}–${w.endeZeit} Uhr` : `${w.beginnZeit} Uhr`);
  return (
    <div className="kalenderblatt bg-weiss pt-3.5 shadow-s2">
      <div className="flex flex-col gap-3 p-5">
        {naechster ? (
          <p className="flex items-center gap-4">
            <span className="zeit text-anzeige-96 leading-none">{teil(naechster, { day: 'numeric' })}</span>
            <span className="flex min-w-0 flex-col text-16 text-tinte-2">
              <span className="text-18 font-bold text-tinte">{teil(naechster, { weekday: 'long' })}</span>
              <span>{teil(naechster, { month: 'long', year: 'numeric' })}</span>
              <span className="tabular-nums">{zeit}</span>
            </span>
          </p>
        ) : (
          <p className="flex min-h-24 items-center text-18 text-tinte-2">{t('datumFehlt')}</p>
        )}
        <p className="font-display text-24 leading-tight font-bold text-balance break-words hyphens-auto">
          {w.titelDe?.trim() || <span className="text-tinte-2">{t('titelFehlt')}</span>}
        </p>
        {kurz ? <p className="text-16 text-pretty text-tinte-2">{kurz}</p> : null}
        <p className="flex flex-wrap gap-x-4 text-16">
          {org ? <span className="font-bold">{organisationen.find((o) => o.wert === org)?.label}</span> : null}
          {ort ? <span>{ort}</span> : null}
        </p>
      </div>
      <div aria-hidden className="relative h-36 overflow-clip">
        <Vorschaubild bild={bilder.find((b) => b.id === w.bildId)}>
          {ding ? (
            <Dingbild name={ding} org={org} className="absolute inset-0 size-full" />
          ) : (
            <Fliese kennung={w.slug || 'neu'} ton={terminTon(org)} className="absolute inset-0 size-full" />
          )}
        </Vorschaubild>
      </div>
    </div>
  );
}
