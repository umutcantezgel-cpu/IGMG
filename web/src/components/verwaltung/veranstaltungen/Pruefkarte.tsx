'use client';

import '@/app/gestaltung/zeitzeile.css';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { wenigBewegung } from '@/components/verwaltung/bewegung/useWandern';
import { useFormwerte, type Formstand } from '@/components/verwaltung/formularstand/useFormstand';
import { tagTeil } from './Takvimblatt';

export type Pruefpunkt = {
  feld: string;
  name: string;
  id: string;
  offen: boolean;
  /** Der deutsche Titel steht noch auf Türkisch: „Alles stimmt“ gilt für ihn nicht */
  tuerkisch: boolean;
};

/** Wie am Aushang: erst was, dann wann und wo, zuletzt der Text */
const REIHE = ['titelDe', 'titelTr', 'datum', 'beginnZeit', 'endeZeit', 'ortDe', 'kurztextDe', 'beschreibungDe', 'beschreibungTr'];

/** Zum Feld gleiten und dort weiterschreiben */
export function zumFeld(id: string) {
  const feld = document.getElementById(id);
  feld?.focus({ preventScroll: true });
  feld?.scrollIntoView({ block: 'center', behavior: wenigBewegung() ? 'auto' : 'smooth' });
}

/**
 * Der Termin aus einer Nachricht oder nach einer Vorlage, wie er jetzt im Formular steht (ADR 0055): groß der Titel, darunter Tag, Uhrzeit, Ort und Text, so wie
 * man es am Aushang läse. Ein Blick genügt, dann gilt „Alles stimmt“ für alle Angaben auf einmal. Wer etwas ändern will, tippt darauf und
 * landet im Feld; was dort geschrieben wird, steht sofort auch hier.
 */
export function Pruefkarte({
  formstand,
  pruefliste,
  behalten,
  onAlles,
}: {
  formstand: Formstand;
  pruefliste: Pruefpunkt[];
  behalten: string[];
  onAlles: () => void;
}) {
  const t = useTranslations('verwaltung.zeitzeile');
  const w = useFormwerte(formstand, {});
  const wert = (feld: string) => {
    const v = w[feld]?.trim() ?? '';
    if (feld === 'datum') return /^\d{4}-\d{2}-\d{2}$/.test(v) ? tagTeil(v, { weekday: 'long', day: 'numeric', month: 'long' }) : v;
    if (feld.startsWith('beschreibung')) return v.replace(/\s*\n\s*/g, '\n');
    return v && feld.endsWith('Zeit') ? t('uhr', { zeit: v }) : v;
  };
  return (
    <div className="flex flex-col gap-5">
      <ul className="wz-karte bg-weiss text-tinte">
        {pruefliste
          .toSorted((a, b) => REIHE.indexOf(a.feld) - REIHE.indexOf(b.feld))
          .map((p) => (
            <li key={p.feld} data-angabe={p.feld} data-offen={p.offen ? '' : undefined}>
              <a
                href={`#${p.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  zumFeld(p.id);
                }}
              >
                <span aria-hidden className="wz-marke">
                  {p.offen ? <span className="sternform" /> : <Check className="size-5" />}
                </span>
                <span className="wz-name">{p.name}</span>
                <span className="wz-wert" lang={p.tuerkisch || p.feld.endsWith('Tr') ? 'tr' : undefined}>
                  {wert(p.feld)}
                </span>
                <span className="sr-only">{t(p.offen ? 'pruefen.offen' : 'pruefen.erledigt')}</span>
                {p.tuerkisch ? <span className="wz-name">{t('pruefen.tuerkisch')}</span> : null}
              </a>
            </li>
          ))}
      </ul>
      {behalten.length ? (
        <p className="text-16 text-minze">{t('pruefen.behalten', { liste: new Intl.ListFormat('de').format(behalten) })}</p>
      ) : null}
      <Button type="button" variant="aufDunkel" size="lg" data-taglicht="" onClick={onAlles} className="druck self-start max-sm:w-full">
        <Check aria-hidden />
        {t('pruefen.alles')}
      </Button>
    </div>
  );
}
