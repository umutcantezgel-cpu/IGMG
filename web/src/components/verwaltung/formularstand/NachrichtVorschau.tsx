'use client';

import { useTranslations } from 'next-intl';
import { dingFuerNachricht } from '@/components/website/nachrichten/bildwahl';
import { Dingbild } from '@/components/website/ornament/Dinge';
import { Fliese } from '@/components/website/ornament/Fliese';
import { datumLang } from '@/lib/i18n/format';
import { ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import type { BildWahl } from '@/server/queries/verwaltung/medien';
import { useFormwerte, type Feldwerte, type Formstand } from './useFormstand';
import { Vorschaubild } from './Vorschaubild';

/** Die Nachricht wie im Aufmacher der Website (und im `NachrichtFenster` der Liste): Bild, Rubrik und Datum, Titel, Kurztext. */
export function NachrichtVorschau({
  formstand,
  anfang,
  kategorien,
  bilder,
}: {
  formstand: Formstand;
  anfang: Feldwerte;
  kategorien: { wert: string; label: string }[];
  bilder: BildWahl[];
}) {
  const t = useTranslations('verwaltung.editor.stand');
  const w = useFormwerte(formstand, anfang);
  const tag = /^\d{4}-\d{2}-\d{2}/.exec(w.veroeffentlichtAm ?? '')?.[0];
  const kurz = ohnePlatzhalter(w.kurztextDe);
  const ding = dingFuerNachricht({ titel: w.titelDe ?? '', kategorie: w.kategorie ?? '' });
  return (
    <div className="bg-gruen-950 text-weiss">
      <div aria-hidden className="relative aspect-16/10 overflow-clip">
        <Vorschaubild bild={bilder.find((b) => b.id === w.bildId)}>
          {ding ? (
            <Dingbild name={ding} className="absolute inset-0 size-full" />
          ) : (
            <Fliese kennung={w.slug || 'neu'} className="absolute inset-0 size-full" />
          )}
        </Vorschaubild>
      </div>
      <div className="flex flex-col gap-3 p-5 pb-6">
        <p className="flex flex-wrap gap-x-3 text-16 text-gruen-100">
          <span className="font-bold text-gold">{w.wichtig ? t('wichtig') : kategorien.find((k) => k.wert === w.kategorie)?.label}</span>
          {tag ? <span>{datumLang(new Date(`${tag}T12:00:00Z`), 'de')}</span> : null}
        </p>
        <p className="font-display text-24 leading-tight font-bold text-balance break-words hyphens-auto">
          {w.titelDe?.trim() || <span className="text-gruen-100">{t('titelFehlt')}</span>}
        </p>
        {kurz ? <p className="text-16 text-pretty text-gruen-100">{kurz}</p> : null}
      </div>
    </div>
  );
}
