'use client';

import { CircleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useContext, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { bereinige, feldId, hatPlatzhalter, SPRACHEN, sprachstand, type Mehrsprachig } from './hilfen';
import { FehlerKontext, NurLesenKontext, SprachKontext } from './kontext';
import { Sprachwahl } from './Sprachwahl';

const eingabe =
  'min-h-12 w-full scroll-mt-32 rounded-md border border-rand bg-weiss px-3.5 text-18 text-tinte placeholder:text-tinte-3 aria-invalid:border-2 aria-invalid:border-fehler disabled:bg-sand';

/** Kennung, Fehlertext am Feld und ARIA-Attribute (aria-invalid, aria-describedby – K-07, K-11). */
function useFeld(pfad: string, hinweis: string | undefined, platzhalter: boolean) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const schluessel = useContext(FehlerKontext)[pfad];
  const nurLesen = useContext(NurLesenKontext);
  const id = feldId(pfad);
  const fehler = schluessel ? t(`fehler.${schluessel}`) : undefined;
  const beschreibung =
    [hinweis ? `${id}-hinweis` : null, platzhalter ? `${id}-platz` : null, fehler ? `${id}-fehler` : null].filter(Boolean).join(' ') ||
    undefined;
  return { id, fehler, t, aria: { id, disabled: nurLesen, 'aria-invalid': fehler ? true : undefined, 'aria-describedby': beschreibung } };
}

type Feld = ReturnType<typeof useFeld>;

/** Beschriftung, Vorlage, Hinweis, Platzhalter-Hinweis und Fehler am Feld. Das Eingabefeld kommt als Kind. */
function Feldrahmen({
  feld,
  label,
  pflicht,
  hinweis,
  vorlage,
  platzhalter,
  children,
}: {
  feld: Feld;
  label: string;
  pflicht?: boolean;
  hinweis?: string;
  vorlage?: string;
  platzhalter: boolean;
  children: ReactNode;
}) {
  const { id, fehler, t } = feld;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-bold">
        {label}
        {pflicht ? <span className="font-normal text-tinte-2"> ({t('pflichtfeld')})</span> : null}
      </label>
      {vorlage ? (
        <p className="border-l-4 border-gold pl-3 text-16 whitespace-pre-line text-tinte-2">
          <span className="sr-only">{t('vorlage')}: </span>
          {vorlage}
        </p>
      ) : null}
      {children}
      {hinweis ? (
        <p id={`${id}-hinweis`} className="text-16 text-tinte-2">
          {hinweis}
        </p>
      ) : null}
      {platzhalter ? (
        <p id={`${id}-platz`} className="text-16 font-bold text-warnung">
          {t('platzhalterFeld')}
        </p>
      ) : null}
      {fehler ? (
        <p id={`${id}-fehler`} className="flex items-start gap-1.5 text-16 font-bold text-fehler">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>{fehler}</span>
        </p>
      ) : null}
    </div>
  );
}

/**
 * Abschnitt des Formulars: links die Überschrift, rechts die Felder (`.formabschnitt`). `wert` ist sein Teil des Inhalts; daraus
 * zählt die Sprungreihe (`Rahmen.tsx`) die offenen Platzhalter. Stehen mehrsprachige Felder direkt im Abschnitt (`mitSprachen`),
 * trägt er die Sprachwahl an der Überschrift; in Listen steht sie am Kopf des Eintrags.
 */
export function Abschnitt({
  id,
  titel,
  wert,
  mitSprachen = false,
  children,
}: {
  id: string;
  titel: string;
  wert: unknown;
  mitSprachen?: boolean;
  children: ReactNode;
}) {
  const stand = mitSprachen ? sprachstand(wert) : null;
  return (
    <section id={`abschnitt-${id}`} aria-labelledby={`${id}-titel`} className="formabschnitt scroll-mt-16">
      <header className="flex flex-col items-start gap-3">
        <h2 id={`${id}-titel`} className="font-display text-24 font-semibold">
          {titel}
        </h2>
        {stand ? <Sprachwahl stand={stand} pfad={id} kurz /> : null}
      </header>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

/** Einzeiliges oder mehrzeiliges Textfeld (Klartext, kein Rich-Text). */
export function TextFeld({
  pfad,
  label,
  wert,
  onChange,
  pflicht = false,
  hinweis,
  vorlage,
  zeilen,
  typ = 'text',
}: {
  pfad: string;
  label: string;
  wert: string;
  onChange: (neu: string) => void;
  pflicht?: boolean;
  hinweis?: string;
  /** Deutscher Text, der hier übersetzt wird; steht über dem Feld */
  vorlage?: string;
  zeilen?: number;
  typ?: 'text' | 'email' | 'tel';
}) {
  const platzhalter = hatPlatzhalter(wert);
  const feld = useFeld(pfad, hinweis, platzhalter);
  return (
    <Feldrahmen feld={feld} label={label} pflicht={pflicht} hinweis={hinweis} vorlage={vorlage} platzhalter={platzhalter}>
      {zeilen ? (
        <textarea
          {...feld.aria}
          rows={zeilen}
          value={wert}
          aria-required={pflicht || undefined}
          onChange={(e) => onChange(e.target.value)}
          className={cn(eingabe, 'py-2.5')}
        />
      ) : (
        <input
          {...feld.aria}
          type={typ}
          value={wert}
          aria-required={pflicht || undefined}
          onChange={(e) => onChange(e.target.value)}
          className={eingabe}
        />
      )}
    </Feldrahmen>
  );
}

/** Ganze Zahl; leer heißt „keine Angabe“ (null). */
export function ZahlFeld({
  pfad,
  label,
  wert,
  onChange,
  min,
  max,
  hinweis,
}: {
  pfad: string;
  label: string;
  wert: number | null;
  onChange: (neu: number | null) => void;
  min?: number;
  max?: number;
  hinweis?: string;
}) {
  const feld = useFeld(pfad, hinweis, false);
  return (
    <Feldrahmen feld={feld} label={label} hinweis={hinweis} platzhalter={false}>
      <input
        {...feld.aria}
        type="number"
        inputMode="numeric"
        step={1}
        min={min}
        max={max}
        value={wert ?? ''}
        onChange={(e) => {
          const zahl = e.target.valueAsNumber;
          onChange(Number.isNaN(zahl) ? null : zahl);
        }}
        className={eingabe}
      />
    </Feldrahmen>
  );
}

/** Auswahl aus festen Werten (Schema-Enum); die Texte kommen aus den Nachrichten. */
export function AuswahlFeld<W extends string>({
  pfad,
  label,
  wert,
  onChange,
  optionen,
}: {
  pfad: string;
  label: string;
  wert: W;
  onChange: (neu: W) => void;
  optionen: readonly { wert: W; text: string }[];
}) {
  const feld = useFeld(pfad, undefined, false);
  return (
    <Feldrahmen feld={feld} label={label} platzhalter={false}>
      <select
        {...feld.aria}
        value={wert}
        onChange={(e) => {
          const gewaehlt = optionen.find((o) => o.wert === e.target.value);
          if (gewaehlt) onChange(gewaehlt.wert);
        }}
        className={eingabe}
      >
        {optionen.map((o) => (
          <option key={o.wert} value={o.wert}>
            {o.text}
          </option>
        ))}
      </select>
    </Feldrahmen>
  );
}

/** Ja/Nein als Häkchen. */
export function SchalterFeld({
  pfad,
  label,
  wert,
  onChange,
}: {
  pfad: string;
  label: string;
  wert: boolean;
  onChange: (neu: boolean) => void;
}) {
  const feld = useFeld(pfad, undefined, false);
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 font-bold">
      <input
        id={feld.id}
        type="checkbox"
        disabled={feld.aria.disabled}
        checked={wert}
        onChange={(e) => onChange(e.target.checked)}
        className="size-6 scroll-mt-32 accent-gruen-700"
      />
      {label}
    </label>
  );
}

/**
 * Mehrsprachiger Text (Muster 4, Schema `mehrsprachig`): das Feld der gewählten Sprache (`Sprachwahl`). Beim Übersetzen steht der
 * deutsche Text darüber. Leere Übersetzungen entfallen aus dem Inhalt. Beim Wechsel kommt das Feld aus der Richtung seiner Sprache.
 */
export function MehrsprachigFeld({
  pfad,
  label,
  wert,
  onChange,
  zeilen,
  pflicht = true,
  hinweis,
}: {
  pfad: string;
  label: string;
  wert: Mehrsprachig;
  onChange: (neu: Mehrsprachig) => void;
  zeilen?: number;
  pflicht?: boolean;
  hinweis?: string;
}) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const { sprache } = useContext(SprachKontext);
  const [stand, setStand] = useState({ sprache, richtung: 0 });
  if (stand.sprache !== sprache) {
    setStand({ sprache, richtung: Math.sign(SPRACHEN.indexOf(sprache) - SPRACHEN.indexOf(stand.sprache)) });
  }
  const deutsch = sprache === 'de';
  return (
    <div key={sprache} className={cn(stand.richtung !== 0 && 'sprachfeld')} style={{ '--richtung': stand.richtung } as CSSProperties}>
      <TextFeld
        pfad={`${pfad}.${sprache}`}
        label={deutsch ? label : `${label} (${t(`sprache.${sprache}`)})`}
        wert={wert[sprache] ?? ''}
        onChange={(text) => onChange(bereinige({ ...wert, [sprache]: text }))}
        pflicht={deutsch && pflicht}
        hinweis={hinweis}
        vorlage={deutsch ? undefined : wert.de}
        zeilen={zeilen}
      />
    </div>
  );
}
