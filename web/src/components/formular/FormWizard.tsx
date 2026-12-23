import { ArrowLeft, Check } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import type { Fehlerstand } from '@/lib/formulare/wizard';
import { cn } from '@/lib/utils';
import { Honigtopf } from './Felder';
import { FehlerZusammenfassung } from './Rueckmeldung';
import { SendenKnopf } from './SendenKnopf';

/**
 * Schritt-Anzeiger (H-B07): unter 1024 px eine Reihe aus Schrittmarken mit Linien (sichtbar), die Schrittliste nur für Lesende;
 * ab 1024 px die Liste mit Fliesen als Marken – `seitenleiste`: eine Spalte links neben dem Formular, `oben`: eine Reihe
 * darüber (Standard).
 */
const SPALTEN_LG: Record<number, string> = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5' };
/** Glasur der erledigten Schritte, der Reihe nach (ADR 0055): Das Formular ist ein Weg aus Fliesen (Koralle bleibt Fehlern und Festen vorbehalten). */
const GLASUR = [
  'bg-kobalt text-weiss',
  'bg-gold text-tinte',
  'bg-tuerkis text-weiss',
  'bg-tuerkis-hell text-tinte',
  'bg-gruen-700 text-weiss',
];
/** Blendet den neuen Schritt in der Überblendung `dauer-wechsel` ein (B-04). */
const BLENDET_EIN: CSSProperties = { '--dauer': 'var(--dauer-wechsel)' } as CSSProperties;

export type WizardGruppe = { titel: string; hinweis?: string; inhalt: ReactNode };
export type WizardSchritt = { titel: string; gruppen: WizardGruppe[] };

/**
 * Schrittmarke (K-008): Fliese in Achtsternform; erledigt glasiert mit Häkchen, aktuell in Tiefgrün mit Ziffer, kommend
 * als blasse, noch nicht gesetzte Fliese.
 */
function Schrittmarke({ nr, stand }: { nr: number; stand: 'erledigt' | 'aktuell' | 'kommend' }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-12 shrink-0 place-items-center font-display text-20 font-bold sternform',
        stand === 'erledigt' && GLASUR[(nr - 1) % GLASUR.length],
        stand === 'aktuell' && 'bg-gruen-950 text-weiss',
        stand === 'kommend' && 'bg-gruen-100 text-tinte',
      )}
    >
      {stand === 'erledigt' ? <Check aria-hidden className="size-5" strokeWidth={3} /> : nr}
    </span>
  );
}

/**
 * FormWizard (B01, C12, FormWizard.dc.html, E-028): Server-Komponente ohne eigenes Client-JavaScript.
 * Alle Schritte stehen im Formular, nur der aktuelle ist sichtbar (`hidden`) – so bleiben Eingaben erhalten.
 * „Weiter“ und „Zurück“ senden das Formular (`richtung`), `wizardSchritt()` prüft auf dem Server den Schritt
 * und die Action rendert den nächsten. Funktioniert auch ohne JavaScript. ALTCHA nur im letzten Schritt.
 * Erster Absende-Knopf im Formular ist ein unsichtbares „Weiter“: Die Eingabetaste geht vor, nicht zurück.
 */
export async function FormWizard({
  sprache,
  schritte,
  aktuell,
  ergebnis,
  felder,
  fehlerTexte = {},
  sendenText,
  altcha,
  gewechselt = false,
  anordnung = 'oben',
  zierde,
}: {
  sprache: 'de' | 'tr' | 'en';
  schritte: WizardSchritt[];
  /** Index des sichtbaren Schritts (0 …) */
  aktuell: number;
  ergebnis?: Fehlerstand;
  /** Feldname → Beschriftung (Fehler-Zusammenfassung) */
  felder: Record<string, string>;
  /** formularspezifische Fehlertexte zusätzlich zu `formulare.fehler` */
  fehlerTexte?: Record<string, string>;
  /** Beschriftung des letzten Knopfs, z. B. „Voranmeldung absenden“ */
  sendenText: string;
  /** `<AltchaFeld key=… />` – wird nur im letzten Schritt gerendert */
  altcha: ReactNode;
  /** true nach einem Schrittwechsel ohne Fehler: der sichtbare Schritt blendet ein (B-04); beim ersten Laden nicht */
  gewechselt?: boolean;
  /** `seitenleiste`: Schrittliste links neben dem Formular ab 1024 px; `oben` (Standard): darüber */
  anordnung?: 'oben' | 'seitenleiste';
  /** Schmuck unter der Schrittliste ab 1024 px (nur `seitenleiste`), z. B. `FormularMosaik` */
  zierde?: ReactNode;
}) {
  const t = await getTranslations({ locale: sprache, namespace: 'formulare' });
  const letzter = schritte.length - 1;
  const schritt = Math.min(Math.max(aktuell, 0), letzter);
  const fehler = { ...(t.raw('fehler') as Record<string, string>), ...fehlerTexte };
  const seitenleiste = anordnung === 'seitenleiste';
  return (
    <div
      data-schritt={schritt}
      className={cn(
        'flex flex-col gap-10',
        seitenleiste && 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:items-start lg:gap-16',
      )}
    >
      <nav aria-label={t('wizard.fortschritt')} className={cn('flex flex-col gap-3', seitenleiste && 'lg:sticky lg:top-6')}>
        {/* Schrittwechsel ohne Fehler: Fokus auf die Schrittzeile (data-fokus), damit Lesende den neuen Schritt hören */}
        <p
          data-fokus={ergebnis ? undefined : true}
          tabIndex={-1}
          className={cn('font-display text-24 leading-tight font-bold outline-none', seitenleiste && 'lg:sr-only')}
        >
          {t('wizard.schrittZeile', { nr: schritt + 1, anzahl: schritte.length, titel: schritte[schritt].titel })}
        </p>
        {/* Unter 1024 px: Schrittmarken mit Linien dazwischen, Linie bis einschließlich dem aktuellen Schritt gefüllt; die Liste darunter lesen Lesende */}
        <div aria-hidden className="flex items-center lg:hidden">
          {schritte.map((s, i) => (
            <Fragment key={s.titel}>
              {i > 0 ? <span className={cn('h-1 flex-1', i <= schritt ? 'bg-tinte' : 'bg-gruen-100')} /> : null}
              <Schrittmarke nr={i + 1} stand={i < schritt ? 'erledigt' : i === schritt ? 'aktuell' : 'kommend'} />
            </Fragment>
          ))}
        </div>
        <ol
          className={cn(
            'sr-only m-0 grid list-none gap-2 p-0 lg:not-sr-only',
            seitenleiste ? 'lg:grid-cols-1 lg:gap-6' : SPALTEN_LG[schritte.length],
          )}
        >
          {schritte.map((s, i) => (
            <li key={s.titel} aria-current={i === schritt ? 'step' : undefined} className="relative flex min-w-0 flex-col gap-1.5">
              {/* Linie über dem Titel ab 1024 px (in der Seitenleiste entfällt sie: die Marke zeigt den Stand) */}
              {seitenleiste ? null : (
                <span aria-hidden className={cn('hidden h-1 lg:mb-3 lg:block', i <= schritt ? 'bg-tinte' : 'bg-gruen-100')} />
              )}
              <span
                className={cn(
                  'flex min-w-0 flex-row items-center gap-4 text-20 leading-tight font-bold',
                  !seitenleiste && 'lg:gap-3',
                  i === schritt ? 'text-tinte' : 'text-tinte-2',
                )}
              >
                <Schrittmarke nr={i + 1} stand={i < schritt ? 'erledigt' : i === schritt ? 'aktuell' : 'kommend'} />
                <span className="min-w-0">{s.titel}</span>
                {i < schritt ? <span className="sr-only">{t('wizard.erledigt')}</span> : null}
              </span>
              {/* Seitenleiste ab 1024 px: Linie Spitze an Spitze zur nächsten Marke, grün bis zur aktuellen; statisch, ohne Bewegung */}
              {seitenleiste && i < letzter ? (
                <span
                  aria-hidden
                  className={cn('absolute top-12 -bottom-6 left-5.5 hidden w-1 lg:block', i < schritt ? 'bg-tinte' : 'bg-gruen-100')}
                />
              ) : null}
            </li>
          ))}
        </ol>
        {zierde ? <div className="mt-8 hidden lg:block">{zierde}</div> : null}
      </nav>
      <div className={'flex min-w-0 flex-col gap-10'}>
        {ergebnis ? (
          <FehlerZusammenfassung
            fehler={ergebnis.fehler}
            feldFehler={ergebnis.feldFehler}
            felder={felder}
            texte={{ fehler, zusammenfassung: t('zusammenfassung') }}
          />
        ) : null}
        <button type="submit" name="richtung" value="weiter" hidden tabIndex={-1} aria-hidden />
        <input type="hidden" name="schritt" value={schritt} />
        <input type="hidden" name="sprache" value={sprache} />
        {schritte.map((s, i) => (
          <div
            key={s.titel}
            hidden={i !== schritt}
            className={cn('flex flex-col gap-12', gewechselt && i === schritt && 'blendet-ein')}
            style={gewechselt && i === schritt ? BLENDET_EIN : undefined}
          >
            {s.gruppen.map((g) => (
              <fieldset key={g.titel} className="m-0 flex min-w-0 flex-col gap-6 border-x-0 border-t-2 border-b-0 border-tinte p-0 pt-4">
                {/* `float`: Die Legende steht dadurch unter der Linie statt auf ihr */}
                <legend className="float-left w-full p-0 font-display text-30 leading-tight font-bold text-balance md:text-36">
                  {g.titel}
                </legend>
                {g.hinweis ? <p className="max-w-text text-18 text-pretty text-tinte-2">{g.hinweis}</p> : null}
                <div className="grid gap-6 sm:grid-cols-2">{g.inhalt}</div>
              </fieldset>
            ))}
          </div>
        ))}
        <Honigtopf label={t('honigtopf')} />
        {schritt === letzter ? altcha : null}
        <div className="flex flex-col gap-3 border-t-2 border-tinte pt-6 sm:flex-row sm:justify-between">
          {schritt > 0 ? (
            <button
              type="submit"
              name="richtung"
              value="zurueck"
              className="inline-flex min-h-14 w-full druck cursor-pointer items-center justify-center gap-3 rounded-pill border-2 border-tinte px-7 text-20 font-bold transition duration-(--dauer-rueckmeldung) hover:bg-gruen-100 sm:w-auto"
            >
              <ArrowLeft aria-hidden className="size-5" />
              {t('wizard.zurueck')}
            </button>
          ) : (
            <span className="hidden sm:block" />
          )}
          {schritt < letzter ? (
            <SendenKnopf
              className="w-full sm:w-auto"
              symbol="weiter"
              name="richtung"
              wert="weiter"
              texte={{ senden: t('wizard.weiter'), sendet: t('sendet') }}
            />
          ) : (
            <SendenKnopf className="w-full sm:w-auto" name="richtung" wert="weiter" texte={{ senden: sendenText, sendet: t('sendet') }} />
          )}
        </div>
      </div>
    </div>
  );
}
