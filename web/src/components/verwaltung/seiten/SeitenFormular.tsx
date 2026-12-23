'use client';

import { BookOpenText, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment, useActionState, useCallback, useEffect, useId, useRef, useState, type FocusEvent, type ReactNode } from 'react';
import { eingabe, Rahmen } from '@/components/verwaltung/Feld';
import { TitelEingabe } from '@/components/verwaltung/formularstand/TitelEingabe';
import { useFormstand, useUngespeichert, type Formstand } from '@/components/verwaltung/formularstand/useFormstand';
import { useOffen } from '@/components/verwaltung/formularstand/useOffen';
import { Vorschaublatt } from '@/components/verwaltung/formularstand/Vorschaublatt';
import { Klappe } from '@/components/verwaltung/Klappe';
import { Meldung } from '@/components/verwaltung/Meldung';
import { MedienWahlDialog, type MedienWahlHandle } from '@/components/verwaltung/medienwahl/MedienWahlDialog';
import { hatPlatzhalter } from '@/components/verwaltung/seiteninhalte/hilfen';
import { SpeicherBalken, Speicherknopf } from '@/components/verwaltung/SpeicherBalken';
import { fokussiereSichtbar } from '@/components/verwaltung/speicherleiste';
import { slugAusTitel } from '@/lib/cms/slugs';
import { religioeseVerweise, type Block } from '@/lib/validierung/bloecke';
import type { SeitenStatus } from '@/lib/validierung/seite';
import { cn } from '@/lib/utils';
import type { SeitenZustand } from '@/server/actions/seiten';
import { BausteinListe, type BausteinListeHandle } from './BausteinListe';
import { SeitenVorschau } from './SeitenVorschau';
import { StandWahl } from './StandWahl';
import type { EditorOptionen } from './typen';

type Aktion = (vorher: SeitenZustand, fd: FormData) => Promise<SeitenZustand>;

/** Startwerte der einfachen Felder (Feldnamen wie `seitenFelder`). */
export type SeitenWerte = {
  id: string;
  titelDe: string;
  titelTr: string;
  titelEn: string;
  beschreibungDe: string;
  beschreibungTr: string;
  beschreibungEn: string;
  slugDe: string;
  slugTr: string;
  slugEn: string;
  organisation: string;
  status: SeitenStatus;
  veroeffentlichenAm: string;
};

const FELDER = Object.keys({
  id: 0,
  titelDe: 0,
  titelTr: 0,
  titelEn: 0,
  beschreibungDe: 0,
  beschreibungTr: 0,
  beschreibungEn: 0,
  slugDe: 0,
  slugTr: 0,
  slugEn: 0,
  organisation: 0,
  status: 0,
  veroeffentlichenAm: 0,
} satisfies Record<keyof SeitenWerte, 0>) as (keyof SeitenWerte)[];

/** Ein Schritt des Editors: große Nummer im Achtstern, Überschrift und eine Linie statt eines weißen Kastens (ADR 0055) */
function Abschnitt({ nr, titel, hinweis, kinder }: { nr: number; titel: string; hinweis?: string; kinder: ReactNode }) {
  return (
    <section aria-labelledby={`abschnitt-${nr}`} className="flex flex-col gap-5 border-t-2 border-tinte pt-6 md:pt-8">
      <div className="flex items-start gap-4 md:gap-5">
        <span aria-hidden className="grid size-14 shrink-0 place-items-center bg-gruen-950 text-weiss sternform md:size-18">
          <span className="font-display text-24 leading-none font-bold md:text-30">{nr}</span>
        </span>
        <div className="flex min-h-14 flex-col justify-center gap-1 md:min-h-18">
          <h2 id={`abschnitt-${nr}`} className="text-24 leading-tight font-bold md:text-36">
            {titel}
          </h2>
          {hinweis ? <p className="max-w-einleitung text-16 text-tinte-2">{hinweis}</p> : null}
        </div>
      </div>
      {kinder}
    </section>
  );
}

/** Adresse mit Umbruchstellen nur nach „/“ und „-“ (X-5): nie mitten in einem Wort. */
function mitUmbruchstellen(adresse: string): ReactNode {
  return adresse.split(/(?<=[/-])/).map((teil, i) => (
    <Fragment key={i}>
      {i > 0 ? <wbr /> : null}
      {teil}
    </Fragment>
  ));
}

/** Was das Speichern ausgelöst hat (Freigabe, geplanter Zeitpunkt, jetzt öffentlich); verschwindet beim Weiterschreiben */
function Standnotiz({ formstand, art, children }: { formstand: Formstand; art: 'info' | 'erfolg'; children: ReactNode }) {
  const offen = useUngespeichert(formstand);
  return (
    <div role="status" className="standnotiz empty:hidden">
      {offen ? null : <Meldung art={art}>{children}</Meldung>}
    </div>
  );
}

/** Pfadteil eines Fehlerschlüssels → Beschriftungsschlüssel unter `baustein.feld` (für die Fehlerliste). */
const FELD_NAMEN: Record<string, string> = {
  inhalt: 'text',
  text: 'text',
  titel: 'titel',
  alt: 'alt',
  unterschrift: 'unterschrift',
  knopf: 'knopf',
  ziel: 'ziel',
  frage: 'frage',
  antwort: 'antwort',
  mediumId: 'datei',
  beschreibung: 'beschreibung',
  sure: 'sure',
  von: 'vonVers',
  bis: 'bisVers',
  nummer: 'nummer',
  anzahl: 'anzahl',
  organisation: 'organisation',
  bilder: 'bilder',
  spalten: 'spaltenAnzahl',
  eintraege: 'frage',
};

/**
 * Editor einer freien Seite (ADR 0032): vier nummerierte Schritte – Titel, Bausteine, Adresse, Veröffentlichung –
 * damit Ehrenamtliche ohne Schulung zurechtkommen. Daneben geht die Seite beim Schreiben mit (`SeitenVorschau`); was beim
 * Speichern passiert, steht in der Leiste (`StandWahl`). Zum Lesen ohne Schreibrecht gibt es `SeitenBlatt`. Alle Felder sind gesteuert; die Bausteine gehen als JSON im
 * verborgenen Feld `bloecke` an die Action, die mit demselben Schema prüft (`pruefeSeite`).
 */
export function SeitenFormular({
  aktion,
  startwerte,
  startBloecke,
  modus,
  optionen,
  zuletzt,
}: {
  aktion: Aktion;
  startwerte: SeitenWerte;
  startBloecke: Block[];
  modus: 'neu' | 'bearbeiten';
  optionen: EditorOptionen;
  /** Letzte Änderung laut Datenbank (ISO) für den Stand in der Speicherleiste */
  zuletzt?: string;
}) {
  const t = useTranslations('verwaltung.seiten');
  const tf = useTranslations('verwaltung.seiten.formular');
  const tb = useTranslations('verwaltung.seiten.baustein');
  const tv = useTranslations('verwaltung');
  const [zustand, absenden, laeuft] = useActionState(aktion, {});
  const [w, setW] = useState<SeitenWerte>(startwerte);
  const [bloecke, setBloecke] = useState<Block[]>(startBloecke);
  const formRef = useRef<HTMLFormElement>(null);
  const formstand = useFormstand(formRef, zustand.gespeichert);
  const meldungRef = useRef<HTMLDivElement>(null);
  const listeRef = useRef<BausteinListeHandle>(null);
  const [aktiv, setAktiv] = useState<string | null>(null);
  const basis = useId();
  const id = useCallback((schluessel: string) => `${basis}-${schluessel.replace(/[^a-zA-Z0-9_-]/g, '-')}`, [basis]);
  const medienWahl = useRef<MedienWahlHandle>(null);
  const bildAuswahl = useCallback(() => medienWahl.current?.waehle() ?? Promise.resolve(null), []);
  const fehler = zustand.feldFehler;
  const f = (feld: string) => (fehler?.[feld] ? t(`fehler.${fehler[feld]}`) : undefined);

  // Nur ein Fehler holt nach oben; nach dem Speichern bleibt man, wo man schreibt (der Stand steht in der Leiste)
  useEffect(() => {
    if (zustand.fehler) fokussiereSichtbar(meldungRef.current);
  }, [zustand]);

  /** Die Vorschau folgt dem Feld, in dem gerade geschrieben wird */
  const folge = (e: FocusEvent<HTMLFieldSetElement>) => {
    const baustein = e.target.closest<HTMLElement>('li[data-wandert]')?.dataset.wandert;
    if (baustein) setAktiv(baustein);
    else if (e.target.closest(`#${CSS.escape(id('kopf'))}`)) setAktiv('kopf');
  };
  /** Aus der Vorschau zum Baustein; das Blatt vom unteren Rand macht dafür Platz */
  const zeige = (blockId: string) => {
    const blatt = document.getElementById(id('vorschau'));
    if (blatt?.matches(':popover-open')) blatt.hidePopover();
    setAktiv(blockId);
    listeRef.current?.zeige(blockId);
  };

  const setze = (feld: keyof SeitenWerte) => (wert: string) => setW((alt) => ({ ...alt, [feld]: wert }));
  const pflicht = tv('pflichtfeld');
  const religioes = religioeseVerweise(bloecke).length > 0;
  const slugVorschlag = w.slugDe || slugAusTitel(w.titelDe || '');
  // Übersetzt ist eine Sprache, wenn Titel und (falls vorhanden) Kurzbeschreibung eine Fassung haben
  const grunddatenUebersetzt = (['Tr', 'En'] as const).filter(
    (s) => w[`titel${s}`].trim() && (!w.beschreibungDe.trim() || w[`beschreibung${s}`].trim()),
  ).length;

  /**
   * Platzhalter in eckigen Klammern im Wert (SB-5, G-05): gestrichelter Rand und ein Hinweis unter dem Feld wie im
   * Seiteninhalte-Editor. Der Hinweis hängt über aria-describedby am Feld (er steht im Hinweis des Rahmens).
   */
  const mitPlatzhalter = (feld: keyof SeitenWerte, hinweis: string | undefined): ReactNode =>
    hatPlatzhalter(w[feld]) ? (
      <>
        {hinweis ? <span className="block">{hinweis}</span> : null}
        <span className="block font-bold text-warnung">{tf('platzhalterFeld')}</span>
      </>
    ) : (
      hinweis
    );
  const platzhalterRand = (feld: keyof SeitenWerte) => hatPlatzhalter(w[feld]) && 'border-2 border-dashed border-warnung';

  const textFeld = (
    feld: keyof SeitenWerte,
    label: string,
    opt: { hinweis?: string; pflicht?: boolean; max?: number; lang?: string; platzhalter?: string; gross?: boolean } = {},
  ) => (
    <Rahmen
      id={id(feld)}
      label={label}
      hinweis={mitPlatzhalter(feld, opt.hinweis)}
      fehler={f(feld)}
      pflicht={opt.pflicht ? pflicht : undefined}
      kinder={(aria) =>
        opt.gross ? (
          <TitelEingabe
            {...aria}
            value={w[feld]}
            maxLength={opt.max}
            placeholder={opt.platzhalter}
            onChange={(e) => setze(feld)(e.target.value.replace(/\s*\n\s*/g, ' '))}
            className={cn(platzhalterRand(feld))}
          />
        ) : (
          <input
            {...aria}
            type="text"
            lang={opt.lang}
            value={w[feld]}
            maxLength={opt.max}
            placeholder={opt.platzhalter}
            onChange={(e) => setze(feld)(e.target.value)}
            className={cn(eingabe, platzhalterRand(feld))}
          />
        )
      }
    />
  );

  const bereichFeld = (feld: keyof SeitenWerte, label: string, opt: { hinweis?: string; lang?: string } = {}) => (
    <Rahmen
      id={id(feld)}
      label={label}
      hinweis={mitPlatzhalter(feld, opt.hinweis)}
      fehler={f(feld)}
      kinder={(aria) => (
        <textarea
          {...aria}
          lang={opt.lang}
          rows={2}
          maxLength={300}
          value={w[feld]}
          onChange={(e) => setze(feld)(e.target.value)}
          // Wächst mit dem Inhalt (mindestens zwei Zeilen), damit nichts im Feld verborgen bleibt
          className={cn(eingabe, 'field-sizing-content min-h-zeilen-2 py-2.5', platzhalterRand(feld))}
        />
      )}
    />
  );

  /** Fehlerliste: „Titel“, „Baustein 3 (Bild): Bildbeschreibung (Türkisch)“ … mit Sprung zum Feld. */
  const fehlerName = (k: string) => {
    const block = /^block:([^:]+):(.*)$/.exec(k);
    if (block) {
      const index = bloecke.findIndex((b) => b.id === block[1]);
      const b = bloecke[index];
      const teile = block[2].split('.');
      const sprache = ['de', 'tr', 'en'].includes(teile.at(-1) ?? '') ? (teile.at(-1) as 'de' | 'tr' | 'en') : null;
      const feld = [...teile].reverse().find((x) => FELD_NAMEN[x]);
      const feldName = feld ? tb(`feld.${FELD_NAMEN[feld]}`) : tb('feld.einstellung');
      const name = b ? tb('bausteinName', { nr: index + 1, typ: tb(`typ.${b.typ}.name`) }) : tb('baustein');
      return `${name}: ${feldName}${sprache && sprache !== 'de' ? ` (${tf(`sprache.${sprache}`)})` : ''}`;
    }
    const sprache = /(Tr|En)$/.exec(k)?.[1];
    const feld = k.replace(/(De|Tr|En)$/, '');
    const name = ['titel', 'beschreibung', 'slug', 'organisation', 'status', 'veroeffentlichenAm'].includes(feld)
      ? tf(`feldname.${feld}`)
      : tf('feldname.bloecke');
    return sprache ? `${name} (${tf(`sprache.${sprache.toLowerCase()}`)})` : name;
  };
  const fehlerListe = Object.keys(fehler ?? {});
  const uebersetzung = useOffen(
    fehlerListe.some((k) => /^(titel|beschreibung)(Tr|En)$/.test(k)),
    zustand,
  );
  const blockFehler = (blockId: string, nurUebersetzung = false) =>
    fehlerListe.some((k) => k.startsWith(`block:${blockId}:`) && (!nurUebersetzung || /\.(tr|en)$/.test(k)));
  const statusHinweis = {
    entwurf: tf('statusEntwurfHinweis'),
    zur_pruefung: tf('statusPruefungHinweis'),
    veroeffentlicht: tf('statusVeroeffentlichtHinweis'),
  }[w.status];
  /** Adresse der Seite je Sprache; ohne eigene Angabe gilt die deutsche */
  const adresse = (s: 'de' | 'tr' | 'en') => {
    const eigene = s === 'tr' ? w.slugTr : s === 'en' ? w.slugEn : '';
    return `${s === 'de' ? '' : `/${s}`}/${eigene || slugVorschlag}`;
  };
  return (
    <form ref={formRef} action={absenden} className="schreibtisch flex flex-col gap-6" noValidate>
      <div ref={meldungRef} tabIndex={-1} className="outline-none">
        {zustand.fehler ? (
          <Meldung art="fehler">
            <p>{t(`fehler.${zustand.fehler}`)}</p>
            {fehlerListe.length ? (
              <ul className="mt-2 list-disc pl-5 font-normal">
                {fehlerListe.map((k) => (
                  <li key={k}>
                    <a href={`#${id(k)}`} className="text-fehler underline">
                      {fehlerName(k)}: {t(`fehler.${fehler?.[k]}`)}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </Meldung>
        ) : null}
      </div>
      <input type="hidden" name="id" value={w.id} />
      <input type="hidden" name="bloecke" value={JSON.stringify(bloecke)} />
      {FELDER.filter((k) => k !== 'id').map((k) => (
        <input key={k} type="hidden" name={k} value={w[k]} />
      ))}

      <div className="schreibtisch-platte">
        <fieldset onFocus={folge} className="flex min-w-0 flex-col gap-10 md:gap-14">
          <Abschnitt
            nr={1}
            titel={tf('abschnittGrunddaten')}
            kinder={
              <div id={id('kopf')} className="schreibblatt grid gap-6 max-md:-mx-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  {textFeld('titelDe', tf('titel'), {
                    pflicht: true,
                    gross: true,
                    max: 160,
                    hinweis: tf('titelHinweis'),
                    platzhalter: tf('titelPlatzhalter'),
                  })}
                </div>
                <div className="md:col-span-2">
                  {bereichFeld('beschreibungDe', tf('beschreibung'), { hinweis: tf('beschreibungHinweis') })}
                </div>
                <Rahmen
                  id={id('organisation')}
                  label={tf('organisation')}
                  hinweis={tf('organisationHinweis')}
                  fehler={f('organisation')}
                  kinder={(aria) => (
                    <select {...aria} value={w.organisation} onChange={(e) => setze('organisation')(e.target.value)} className={eingabe}>
                      {optionen.organisationen.map((o) => (
                        <option key={o.wert} value={o.wert}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  )}
                />
                <Klappe
                  titel={tf('abschnittUebersetzungen')}
                  stand={tb('uebersetzungStand', { anzahl: grunddatenUebersetzt })}
                  className="border-t border-rand pt-1 md:col-span-2"
                  {...uebersetzung}
                >
                  <p className="text-16 text-tinte-2">{tf('uebersetzungenHinweis')}</p>
                  <div className="mt-4 mb-3 grid gap-6 lg:grid-cols-2">
                    {(['Tr', 'En'] as const).map((s) => (
                      <fieldset key={s} className="flex min-w-0 flex-col gap-4">
                        <legend className="mb-2 font-bold">{tf(`sprache.${s.toLowerCase()}`)}</legend>
                        {textFeld(`titel${s}`, tf('feldSprache', { feld: tf('titel'), sprache: tf(`sprache.${s.toLowerCase()}`) }), {
                          max: 160,
                          lang: s.toLowerCase(),
                        })}
                        {bereichFeld(
                          `beschreibung${s}`,
                          tf('feldSprache', { feld: tf('beschreibung'), sprache: tf(`sprache.${s.toLowerCase()}`) }),
                          {
                            lang: s.toLowerCase(),
                          },
                        )}
                      </fieldset>
                    ))}
                  </div>
                </Klappe>
              </div>
            }
          />

          <Abschnitt
            nr={2}
            titel={tf('abschnittBausteine')}
            hinweis={tf('bausteineHinweis')}
            kinder={
              <>
                {fehler?.bloecke ? (
                  <p id={id('bloecke')} tabIndex={-1} className="font-bold text-fehler">
                    {f('bloecke')}
                  </p>
                ) : null}
                <BausteinListe
                  ref={listeRef}
                  bloecke={bloecke}
                  setzeBloecke={setBloecke}
                  optionen={optionen}
                  bildAuswahl={bildAuswahl}
                  feldId={id}
                  fehlerText={(k) => (fehler?.[k] ? t(`fehler.${fehler[k]}`) : undefined)}
                  hatFehler={blockFehler}
                  startZu={modus === 'bearbeiten'}
                />
              </>
            }
          />

          <Abschnitt
            nr={3}
            titel={tf('abschnittAdresse')}
            hinweis={tf('adresseHinweis')}
            kinder={
              <div className="grid gap-4 md:grid-cols-3">
                {(['De', 'Tr', 'En'] as const).map((s) => {
                  const feld = `slug${s}` as const;
                  const sprache = s.toLowerCase() as 'de' | 'tr' | 'en';
                  return (
                    <div key={s} className="flex min-w-0 flex-col gap-1.5">
                      {textFeld(feld, tf('feldSprache', { feld: tf('slug'), sprache: tf(`sprache.${sprache}`) }), {
                        max: 80,
                        hinweis: s === 'De' ? tf('slugHinweis') : tf('slugUebersetzungHinweis'),
                        platzhalter: s === 'De' ? slugVorschlag : undefined,
                      })}
                      <p className="text-16 break-words text-tinte-2">
                        {tf('slugVorschau')}{' '}
                        <span className="font-bold hyphens-none text-tinte">{mitUmbruchstellen(adresse(sprache))}</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            }
          />

          <Abschnitt
            nr={4}
            titel={tf('abschnittVeroeffentlichung')}
            kinder={
              <div className="flex flex-col gap-4">
                <p id={id('status-hinweis')} className="max-w-einleitung text-18">
                  {statusHinweis}
                </p>
                {optionen.darfVeroeffentlichen ? null : <p className="text-16 text-tinte-2">{tf('statusVeroeffentlichtGesperrt')}</p>}
                {f('status') ? <p className="font-bold text-fehler">{f('status')}</p> : null}
                {religioes && !optionen.darfReligioes ? (
                  <Meldung art="info">
                    <span className="inline-flex items-start gap-2">
                      <BookOpenText aria-hidden className="mt-0.5 size-5 shrink-0" />
                      {tf('religioesHinweis')}
                    </span>
                  </Meldung>
                ) : null}
                <div className="max-w-md">
                  <Rahmen
                    id={id('veroeffentlichenAm')}
                    label={
                      <span className="inline-flex items-center gap-2">
                        <Clock aria-hidden className="size-5 text-gruen-700" />
                        {tf('veroeffentlichenAm')}
                      </span>
                    }
                    hinweis={tf('veroeffentlichenAmHinweis')}
                    fehler={f('veroeffentlichenAm')}
                    kinder={(aria) => (
                      <input
                        {...aria}
                        type="datetime-local"
                        value={w.veroeffentlichenAm}
                        onChange={(e) => setze('veroeffentlichenAm')(e.target.value)}
                        className={eingabe}
                      />
                    )}
                  />
                </div>
              </div>
            }
          />
        </fieldset>
        <Vorschaublatt id={id('vorschau')}>
          <SeitenVorschau
            bloecke={bloecke}
            titel={{ de: w.titelDe, tr: w.titelTr, en: w.titelEn }}
            beschreibung={{ de: w.beschreibungDe, tr: w.beschreibungTr, en: w.beschreibungEn }}
            kennung={w.organisation ? optionen.organisationen.find((o) => o.wert === w.organisation)?.label : undefined}
            adresse={{ de: adresse('de'), tr: adresse('tr'), en: adresse('en') }}
            aktiv={aktiv}
            zeige={zeige}
          />
        </Vorschaublatt>
      </div>

      <MedienWahlDialog ref={medienWahl} bilder={optionen.bilder} />
      {zustand.hinweis && zustand.gespeichert ? (
        <Standnotiz key={zustand.gespeichert} formstand={formstand} art={zustand.hinweis === 'religioesePruefung' ? 'info' : 'erfolg'}>
          {t(`hinweis.${zustand.hinweis}`)}
        </Standnotiz>
      ) : null}
      <SpeicherBalken
        stand={{
          formstand,
          neu: modus === 'neu',
          laeuft,
          gespeichert: zustand.gespeichert,
          zuletzt,
          // Mit Hinweis sagt ihn die Notiz über der Leiste an
          ansage: zustand.hinweis ? '' : t('gespeichert'),
        }}
        schalter={
          <StandWahl
            id={id('status')}
            wert={w.status}
            setze={setze('status')}
            darfVeroeffentlichen={optionen.darfVeroeffentlichen}
            hinweisId={id('status-hinweis')}
            fehler={f('status')}
          />
        }
        vorschau={id('vorschau')}
      >
        <Speicherknopf laeuft={laeuft}>{modus === 'neu' ? tf('erstellen') : tf('speichern')}</Speicherknopf>
      </SpeicherBalken>
    </form>
  );
}
