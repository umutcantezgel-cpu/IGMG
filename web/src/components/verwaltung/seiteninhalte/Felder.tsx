'use client';

import '@/app/gestaltung/kapitel.css';
import { Check, CircleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useContext, useState, type CSSProperties, type ReactNode } from 'react';
import { Klappe } from '@/components/verwaltung/Klappe';
import { cn } from '@/lib/utils';
import { bereinige, gehoertZu, hatPlatzhalter, istLeer, SPRACHEN, sprachstand, zaehlePlatzhalter, type Mehrsprachig } from './hilfen';
import { FehlerKontext, KapitelKontext, NurLesenKontext, SprachKontext, useFeldId } from './kontext';
import { Sprachwahl } from './Sprachwahl';

const eingabe =
  'min-h-12 w-full scroll-mt-32 rounded-md border border-rand bg-weiss px-3.5 text-18 text-tinte placeholder:text-tinte-3 aria-invalid:border-2 aria-invalid:border-fehler';

/** Kennung, Fehlertext am Feld und ARIA-Attribute (aria-invalid, aria-describedby – K-07, K-11). */
function useFeld(pfad: string, hinweis: string | undefined, platzhalter: boolean) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const fehler: string | undefined = useContext(FehlerKontext)[pfad];
  const nurLesen = useContext(NurLesenKontext);
  const id = useFeldId()(pfad);
  const beschreibung =
    [hinweis ? `${id}-hinweis` : null, platzhalter ? `${id}-platz` : null, fehler ? `${id}-fehler` : null].filter(Boolean).join(' ') ||
    undefined;
  return { id, fehler, nurLesen, t, aria: { id, 'aria-invalid': fehler ? true : undefined, 'aria-describedby': beschreibung } };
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

/** Angabe in der Leseansicht: Beschriftung und Text, ohne Rahmen. */
export function Leseangabe({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="leseangabe">
      {label ? <p className="leseangabe-name">{label}</p> : null}
      <div className="leseangabe-text">{children}</div>
    </div>
  );
}

export type AbschnittProps = {
  id: string;
  titel: string;
  wert: unknown;
  /** Teile des Inhalts, deren Felder hier stehen; ohne Angabe heißt der Teil wie der Abschnitt */
  pfade?: readonly string[];
  mitSprachen?: boolean;
  children: ReactNode;
};
export const pfadeVon = ({ id, pfade }: Pick<AbschnittProps, 'id' | 'pfade'>): readonly string[] => pfade ?? [id];

/**
 * Abschnitt des Formulars. Hat das Formular mehrere, ist jeder ein Kapitel zum Auf- und Zuklappen (`Klappe`); was zugeklappt
 * ist, geht trotzdem mit, denn alle Werte liegen im Formular. `wert` ist sein Teil des Inhalts: Daraus liest das Verzeichnis
 * (`Kapitelweiser.tsx`), wo noch Platzhalter und Ungespeichertes liegen. Stehen mehrsprachige Felder direkt im Abschnitt
 * (`mitSprachen`), beginnt er mit der Sprachwahl; in Listen steht sie am Kopf des Eintrags.
 */
export function Abschnitt({ id, titel, wert, pfade, mitSprachen = false, children }: AbschnittProps) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const nurLesen = useContext(NurLesenKontext);
  const kapitel = useContext(KapitelKontext);
  const teile = pfadeVon({ id, pfade });
  const bemaengelt = Object.keys(useContext(FehlerKontext)).some((pfad) => gehoertZu(pfad, teile));
  const stand = mitSprachen && !nurLesen ? sprachstand(wert) : null;
  const platzhalter = zaehlePlatzhalter(wert);
  const ueberschrift = (
    <h2 id={`${id}-titel`} className="kapitelname">
      {titel}
    </h2>
  );
  const blatt = (
    <div className="kapitelblatt">
      {stand ? <Sprachwahl stand={stand} pfade={teile} /> : null}
      {nurLesen && istLeer(wert) ? <p className="leseleer">{t('leer')}</p> : children}
    </div>
  );
  return (
    <section id={`abschnitt-${id}`} data-kapitel={id} aria-labelledby={`${id}-titel`} className="formkapitel">
      {kapitel ? (
        <Klappe
          open={kapitel.offen.has(id)}
          data-sofort={kapitel.sofort === id || undefined}
          onToggle={(e) => {
            if (e.target === e.currentTarget) kapitel.klappe(id, e.currentTarget.open);
          }}
          kopfKlasse="kapitelkopf"
          titel={ueberschrift}
          stand={
            bemaengelt ? (
              <span className="flex items-center gap-1.5 font-bold text-fehler">
                <CircleAlert aria-hidden className="size-5" />
                {t('stand.fehler')}
              </span>
            ) : kapitel.geaendert.has(id) ? (
              <span className="flex items-center gap-2 font-bold text-tinte">
                <span aria-hidden className="statusstern kapitelstern" />
                {t('kapitelOffen')}
              </span>
            ) : platzhalter > 0 ? (
              t('offenePlatzhalter', { anzahl: platzhalter })
            ) : null
          }
        >
          {blatt}
        </Klappe>
      ) : (
        <>
          <header className="kapitelkopf flex items-center">{ueberschrift}</header>
          {blatt}
        </>
      )}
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
  max,
  inputMode,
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
  typ?: 'text' | 'email' | 'tel' | 'url' | 'time';
  max?: number;
  inputMode?: 'decimal';
}) {
  const platzhalter = hatPlatzhalter(wert);
  const feld = useFeld(pfad, hinweis, platzhalter);
  if (feld.nurLesen) {
    // Leere Angaben entfallen; fehlt nur die Übersetzung, steht es da
    if (!wert.trim() && !vorlage?.trim()) return null;
    return <Leseangabe label={label}>{wert.trim() ? wert : <span className="text-tinte-2">{feld.t('stand.leer')}</span>}</Leseangabe>;
  }
  return (
    <Feldrahmen feld={feld} label={label} pflicht={pflicht} hinweis={hinweis} vorlage={vorlage} platzhalter={platzhalter}>
      {zeilen ? (
        <textarea
          {...feld.aria}
          rows={zeilen}
          value={wert}
          maxLength={max}
          aria-required={pflicht || undefined}
          onChange={(e) => onChange(e.target.value)}
          style={{ '--zeilen': zeilen } as CSSProperties}
          className={cn(eingabe, 'waechst-mit py-2.5')}
        />
      ) : (
        <input
          {...feld.aria}
          type={typ}
          inputMode={inputMode}
          value={wert}
          maxLength={max}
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
  if (feld.nurLesen) return wert === null ? null : <Leseangabe label={label}>{wert}</Leseangabe>;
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
  hinweis,
}: {
  pfad: string;
  label: string;
  wert: W;
  onChange: (neu: W) => void;
  optionen: readonly { wert: W; text: string }[];
  hinweis?: string;
}) {
  const feld = useFeld(pfad, hinweis, false);
  if (feld.nurLesen) return <Leseangabe label={label}>{optionen.find((o) => o.wert === wert)?.text ?? wert}</Leseangabe>;
  return (
    <Feldrahmen feld={feld} label={label} hinweis={hinweis} platzhalter={false}>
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
  if (feld.nurLesen)
    return wert ? (
      <p className="flex items-center gap-2">
        <Check aria-hidden className="size-5 shrink-0 text-gruen-700" />
        {label}
      </p>
    ) : null;
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 font-bold">
      <input
        id={feld.id}
        type="checkbox"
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
  max,
}: {
  pfad: string;
  label: string;
  wert: Mehrsprachig;
  onChange: (neu: Mehrsprachig) => void;
  zeilen?: number;
  pflicht?: boolean;
  hinweis?: string;
  max?: number;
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
        max={max}
      />
    </div>
  );
}
