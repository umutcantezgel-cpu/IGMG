import '@/app/gestaltung/formular.css';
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
/** „Weiter“ und „Absenden“ nehmen am Telefon den Platz neben „Zurück“ ein */
const WEITER = 'leading-tight max-sm:flex-1 max-sm:px-5';
/**
 * Platz eines Schritts auf dem Weg: `--wizard-schritt` am Formular läuft zum neuen Schritt, die Schritte folgen; Linien und Marken
 * folgen `--wizard-stand`, wie weit das Formular ausgefüllt ist (formular.css, B-04).
 */
const platz = (i: number) => ({ '--i': i }) as CSSProperties;

type Schrittstand = 'erledigt' | 'aktuell' | 'kommend';

export type WizardGruppe = { titel: string; hinweis?: string; inhalt: ReactNode };
/** `vorab`: steht über den Feldern, solange dieser Schritt offen ist (Angabenblatt der Voranmeldung) */
export type WizardSchritt = { titel: string; vorab?: ReactNode; gruppen: WizardGruppe[] };

/**
 * Schrittmarke (K-008): Fliese in Achtsternform; erledigt grün mit Häkchen, aktuell golden mit Ziffer, kommend als blasse,
 * noch nicht gesetzte Fliese. Jeder erledigte Schritt sieht gleich aus: Bunte Marken wirkten wie eine Bedeutung.
 */
function Schrittmarke({ nr, stand, setztSich }: { nr: number; stand: Schrittstand; setztSich: boolean }) {
  return (
    <span
      aria-hidden
      style={platz(nr - 1)}
      className={cn(
        // Große Schrift am Telefon: Sechs Marken nebeneinander bleiben so breit wie das Bild
        'grid size-12 shrink-0 place-items-center font-display text-20 font-bold sternform gross:size-[12vw] gross:text-[6vw]',
        stand === 'erledigt' && 'bg-zypresse text-weiss',
        stand === 'erledigt' && setztSich && 'wizard-gesetzt',
        stand === 'aktuell' && 'bg-gold text-tinte',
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
 * Beim Schrittwechsel setzt sich die Marke des erledigten Schritts, die Linie wächst zur nächsten, und der neue Schritt kommt
 * aus der Laufrichtung („Zurück“ von links) – nur in CSS, deshalb nie beim ersten Laden.
 * Erster Absende-Knopf im Formular ist ein unsichtbares „Weiter“: Die Eingabetaste geht vor, nicht zurück.
 * Am Telefon kurz (Welle 17): `FormularInsel` rollt nach jedem Schritt an den Anfang dieses Blocks, die Überschrift einer
 * einzelnen Gruppe steht nur für Lesende (sie wiederholt die Schrittzeile), „Zurück“ liegt klein neben „Weiter“.
 * `aendern` (Welle 19): Der Schritt wurde vom Angabenblatt aus geöffnet. Alles andere bleibt erledigt, und es gibt nur einen Weg:
 * „Weiter zum Blatt“ (`richtung=blatt`).
 */
export async function FormWizard({
  sprache,
  schritte,
  aktuell,
  aendern = false,
  fertig = [],
  fokusImBlatt = false,
  ergebnis,
  felder,
  fehlerTexte = {},
  sendenText,
  altcha,
  anordnung = 'oben',
  zierde,
  begleiter,
}: {
  sprache: 'de' | 'tr' | 'en';
  schritte: WizardSchritt[];
  /** Index des sichtbaren Schritts (0 …) */
  aktuell: number;
  /** vom Angabenblatt aus geöffnet: „Weiter“ führt dorthin zurück */
  aendern?: boolean;
  /** Schritte, die schon ausgefüllt mitkommen (Geschwisterkind): von Anfang an mit Häkchen */
  fertig?: readonly number[];
  /** der Fokus gehört einer Stelle in `vorab` (dort `data-fokus`), nicht der Schrittzeile */
  fokusImBlatt?: boolean;
  ergebnis?: Fehlerstand;
  /** Feldname → Beschriftung (Fehler-Zusammenfassung) */
  felder: Record<string, string>;
  /** formularspezifische Fehlertexte zusätzlich zu `formulare.fehler` */
  fehlerTexte?: Record<string, string>;
  /** Beschriftung des letzten Knopfs, z. B. „Voranmeldung absenden“ */
  sendenText: string;
  /** `<AltchaFeld key=… />` – wird nur im letzten Schritt gerendert */
  altcha: ReactNode;
  /** `seitenleiste`: Schrittliste links neben dem Formular ab 1024 px; `oben` (Standard): darüber */
  anordnung?: 'oben' | 'seitenleiste';
  /** Schmuck unter der Schrittliste ab 1024 px (nur `seitenleiste`), z. B. `FormularMosaik` */
  zierde?: ReactNode;
  /** Gegenstand, der mitwächst (nur `seitenleiste`): klein neben der Schrittzeile, ab 1024 px groß unter der Liste */
  begleiter?: ReactNode;
}) {
  const t = await getTranslations({ locale: sprache, namespace: 'formulare' });
  const letzter = schritte.length - 1;
  const schritt = Math.min(Math.max(aktuell, 0), letzter);
  const fehler = { ...(t.raw('fehler') as Record<string, string>), ...fehlerTexte };
  const seitenleiste = anordnung === 'seitenleiste';
  const zumBlatt = aendern && schritt < letzter;
  /** Wie weit das Formular ausgefüllt ist: Beim Ändern bleiben die übrigen Schritte erledigt */
  const weit = zumBlatt ? letzter : schritt;
  const stand = (i: number): Schrittstand => (i === schritt ? 'aktuell' : i < weit || fertig.includes(i) ? 'erledigt' : 'kommend');
  const weiter = zumBlatt ? 'blatt' : 'weiter';
  return (
    <div
      data-schritt={weit}
      style={{ '--wizard-schritt': schritt, '--wizard-stand': weit } as CSSProperties}
      className={cn(
        'wizard flex flex-col gap-6 lg:gap-10',
        seitenleiste && 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:items-start lg:gap-16',
      )}
    >
      <nav
        aria-label={t('wizard.fortschritt')}
        className={cn(
          'grid items-center gap-x-3 gap-y-3 lg:flex lg:flex-col lg:items-stretch',
          begleiter ? 'grid-cols-[minmax(0,1fr)_auto]' : 'grid-cols-1',
          seitenleiste && 'lg:sticky lg:top-6',
        )}
      >
        {/* Schrittwechsel ohne Fehler: Fokus auf die Schrittzeile (data-fokus), damit Lesende den neuen Schritt hören */}
        <p
          data-fokus={ergebnis || fokusImBlatt ? undefined : true}
          tabIndex={-1}
          className={cn('font-display text-24 leading-tight font-bold outline-none', seitenleiste && 'lg:sr-only')}
        >
          {t('wizard.schrittZeile', { nr: schritt + 1, anzahl: schritte.length, titel: schritte[schritt].titel })}
        </p>
        {begleiter ? <div className="w-18 lg:order-last lg:mt-6 lg:w-64 lg:max-w-full">{begleiter}</div> : null}
        {/* Unter 1024 px: Schrittmarken mit Linien dazwischen, Linie bis einschließlich dem aktuellen Schritt gefüllt; die Liste darunter lesen Lesende */}
        <div aria-hidden className="col-span-full flex items-center lg:hidden">
          {schritte.map((s, i) => (
            <Fragment key={s.titel}>
              {i > 0 ? <span className="wizard-linie h-1 flex-1" style={platz(i)} /> : null}
              <Schrittmarke nr={i + 1} stand={stand(i)} setztSich={!fertig.includes(i)} />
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
              {seitenleiste ? null : <span aria-hidden className="wizard-linie hidden h-1 lg:mb-3 lg:block" style={platz(i)} />}
              <span
                className={cn(
                  'flex min-w-0 flex-row items-center gap-4 text-20 leading-tight font-bold',
                  !seitenleiste && 'lg:gap-3',
                  i === schritt ? 'text-tinte' : 'text-tinte-2',
                )}
              >
                <Schrittmarke nr={i + 1} stand={stand(i)} setztSich={!fertig.includes(i)} />
                <span className="min-w-0">{s.titel}</span>
                {stand(i) === 'erledigt' ? <span className="sr-only">{t('wizard.erledigt')}</span> : null}
              </span>
              {/* Seitenleiste ab 1024 px: Linie Spitze an Spitze zur nächsten Marke, gefüllt bis zur aktuellen */}
              {seitenleiste && i < letzter ? (
                <span
                  aria-hidden
                  className="wizard-linie wizard-linie-ab absolute top-12 -bottom-6 left-5.5 hidden w-1 lg:block"
                  style={platz(i + 1)}
                />
              ) : null}
            </li>
          ))}
        </ol>
        {zierde ? <div className="mt-8 hidden lg:block">{zierde}</div> : null}
      </nav>
      <div className="flex min-w-0 flex-col gap-8 lg:gap-10">
        {ergebnis ? (
          <FehlerZusammenfassung
            fehler={ergebnis.fehler}
            feldFehler={ergebnis.feldFehler}
            felder={felder}
            texte={{ fehler, zusammenfassung: t('zusammenfassung') }}
          />
        ) : null}
        <button type="submit" name="richtung" value={weiter} hidden tabIndex={-1} aria-hidden />
        <input type="hidden" name="schritt" value={schritt} />
        <input type="hidden" name="sprache" value={sprache} />
        {schritte.map((s, i) => (
          <div key={s.titel} hidden={i !== schritt} className="wizard-schritt flex flex-col gap-10 lg:gap-12" style={platz(i)}>
            {i === schritt ? s.vorab : null}
            {s.gruppen.map((g) => (
              <fieldset
                key={g.titel}
                className={cn(
                  'm-0 flex min-w-0 flex-col gap-6 border-x-0 border-t-2 border-b-0 border-tinte p-0 pt-4',
                  s.gruppen.length === 1 && 'max-lg:border-t-0 max-lg:pt-0',
                )}
              >
                {/* `float`: Die Legende steht dadurch unter der Linie statt auf ihr. Allein im Schritt wiederholt sie die Schrittzeile
                    darüber: dann unter 1024 px nur für Lesende */}
                <legend
                  className={cn(
                    'float-left w-full p-0 font-display text-24 leading-tight font-bold text-balance sm:text-30 md:text-36',
                    s.gruppen.length === 1 && 'max-lg:sr-only',
                  )}
                >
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
        <div className="flex items-stretch gap-3 border-t-2 border-tinte pt-6 sm:justify-between">
          {schritt > 0 && !zumBlatt ? (
            <button
              type="submit"
              name="richtung"
              value="zurueck"
              className="inline-flex min-h-14 shrink-0 druck cursor-pointer items-center justify-center gap-2 rounded-pill border-2 border-tinte px-5 text-18 font-bold transition duration-(--dauer-rueckmeldung) hover:bg-gruen-100 sm:gap-3 sm:px-7 sm:text-20"
            >
              <ArrowLeft aria-hidden className="size-5" />
              {t('wizard.zurueck')}
            </button>
          ) : (
            <span className="max-sm:hidden" />
          )}
          {schritt < letzter ? (
            <SendenKnopf
              className={WEITER}
              symbol="weiter"
              name="richtung"
              wert={weiter}
              texte={{ senden: t(zumBlatt ? 'wizard.zumBlatt' : 'wizard.weiter'), sendet: t('sendet') }}
            />
          ) : (
            <SendenKnopf className={WEITER} name="richtung" wert="weiter" texte={{ senden: sendenText, sendet: t('sendet') }} />
          )}
        </div>
      </div>
    </div>
  );
}
