'use client';

import { useTranslations } from 'next-intl';
import { useActionState, useEffect, useId, useRef, type ReactNode } from 'react';
import { eingabe, Rahmen } from '@/components/verwaltung/Feld';
import { AnkuendigungVorschau, type BlockWoerter } from '@/components/verwaltung/formularstand/AnkuendigungVorschau';
import { useBlicksprache } from '@/components/verwaltung/formularstand/Blicksprache';
import { StatusSchalter } from '@/components/verwaltung/formularstand/StatusSchalter';
import { TitelEingabe } from '@/components/verwaltung/formularstand/TitelEingabe';
import { useFormstand } from '@/components/verwaltung/formularstand/useFormstand';
import { useOffen } from '@/components/verwaltung/formularstand/useOffen';
import { Vorschaublatt } from '@/components/verwaltung/formularstand/Vorschaublatt';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Statusstern } from '@/components/verwaltung/register/Statusstern';
import { SpeicherBalken, Speicherknopf } from '@/components/verwaltung/SpeicherBalken';
import { cn } from '@/lib/utils';
import { PRIORITAETEN } from '@/lib/validierung/ankuendigung';
import type { SpeicherZustand } from '@/server/actions/ankuendigungen';
import { Endwahl } from './Endwahl';
import type { AnkuendigungWerte } from './werte';

type Aktion = (vorher: SpeicherZustand, fd: FormData) => Promise<SpeicherZustand>;

const SPRACHEN = ['Tr', 'En'] as const;

/** Feldname ohne Sprachendung → Beschriftungsschlüssel unter `formular` (Fehler-Zusammenfassung). */
const FELD_LABEL: Record<string, string> = {
  titel: 'titel',
  inhalt: 'inhalt',
  prioritaet: 'prioritaet',
  organisation: 'organisation',
  sichtbarAbDatum: 'sichtbarAbDatum',
  sichtbarAbZeit: 'sichtbarAbZeit',
  laeuftAbDatum: 'laeuftAbDatum',
  laeuftAbZeit: 'laeuftAbZeit',
  link: 'link',
  status: 'status',
};

function Abschnitt({ titel, kinder, blatt = false }: { titel: string; kinder: ReactNode; blatt?: boolean }) {
  return (
    <fieldset className={blatt ? 'schreibblatt' : 'formabschnitt'}>
      <legend>{titel}</legend>
      <div className="clear-both grid gap-4 md:grid-cols-2">{kinder}</div>
    </fieldset>
  );
}

/**
 * Formular „Ankündigung“ (V04, E-033): Titel und Text, Priorität, Organisation, Sichtbarkeit (Beginn und Ende je als
 * Datum und Uhrzeit), optionaler Link, Übersetzungen und Veröffentlichung. Der Server prüft mit demselben Schema. Daneben steht
 * die Ankündigung so, wie die Website sie zeigt; sie wechselt die Sprache mit dem Feld, in dem gerade geschrieben wird.
 */
export function AnkuendigungsFormular({
  aktion,
  startwerte,
  modus,
  organisationen,
  woerter,
  nurLesen = false,
  zuletzt,
}: {
  aktion: Aktion;
  startwerte: AnkuendigungWerte;
  modus: 'neu' | 'bearbeiten';
  organisationen: { wert: string; label: string }[];
  /** Wörter des Blocks auf der Website für die Vorschau */
  woerter: BlockWoerter;
  nurLesen?: boolean;
  /** Letzte Änderung laut Datenbank (ISO) für den Stand in der Speicherleiste */
  zuletzt?: string;
}) {
  const t = useTranslations('verwaltung.ankuendigungen');
  const tv = useTranslations('verwaltung');
  const [zustand, absenden, laeuft] = useActionState(aktion, {});
  const w: AnkuendigungWerte = (zustand.werte as AnkuendigungWerte | undefined) ?? startwerte;
  const fehler = zustand.feldFehler;
  const f = (feld: string) => (fehler?.[feld] ? t(`fehler.${fehler[feld]}`) : undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const formstand = useFormstand(formRef, zustand.gespeichert);
  const blick = useBlicksprache();
  const meldungRef = useRef<HTMLDivElement>(null);
  const basisId = useId();
  const id = (feld: string) => `${basisId}-${feld}`;
  const pflicht = tv('pflichtfeld');
  const fehlerListe = Object.keys(fehler ?? {});
  const uebersetzung = useOffen(
    fehlerListe.some((k) => /(Tr|En)$/.test(k)),
    zustand,
  );
  const veroeffentlicht = w.status === 'veroeffentlicht';

  // Nur ein Fehler holt nach oben; nach dem Speichern bleibt man, wo man schreibt (der Stand steht in der Leiste)
  useEffect(() => {
    if (zustand.fehler) meldungRef.current?.focus();
  }, [zustand]);

  /** Name eines Felds für die Fehler-Zusammenfassung; bei Übersetzungen mit Sprache. */
  const bezeichnung = (feld: string) => {
    const basis = feld.replace(/(De|Tr|En)$/, '');
    const name = FELD_LABEL[basis] ? t(`formular.${FELD_LABEL[basis]}`) : feld;
    return /(Tr|En)$/.test(feld) ? t('formular.feldSprache', { feld: name, sprache: t(`formular.sprache.${feld.slice(-2)}`) }) : name;
  };

  const feldText = (
    feld: string,
    label: string,
    opt: { hinweis?: string; pflicht?: boolean; platzhalter?: string; max?: number; typ?: string } = {},
  ) => (
    <Rahmen
      id={id(feld)}
      label={label}
      hinweis={opt.hinweis}
      fehler={f(feld)}
      pflicht={opt.pflicht ? pflicht : undefined}
      kinder={(aria) =>
        feld === 'titelDe' ? (
          <TitelEingabe {...aria} name={feld} defaultValue={w[feld] ?? ''} required={opt.pflicht} maxLength={opt.max} />
        ) : (
          <input
            {...aria}
            name={feld}
            type={opt.typ ?? 'text'}
            defaultValue={w[feld] ?? ''}
            required={opt.pflicht}
            maxLength={opt.max}
            placeholder={opt.platzhalter}
            className={eingabe}
          />
        )
      }
    />
  );

  const feldBereich = (feld: string, label: string, opt: { hinweis?: string; pflicht?: boolean; zeilen?: number; max?: number } = {}) => (
    <div className="md:col-span-2">
      <Rahmen
        id={id(feld)}
        label={label}
        hinweis={opt.hinweis}
        fehler={f(feld)}
        pflicht={opt.pflicht ? pflicht : undefined}
        kinder={(aria) => (
          <textarea
            {...aria}
            name={feld}
            rows={opt.zeilen ?? 4}
            defaultValue={w[feld] ?? ''}
            required={opt.pflicht}
            maxLength={opt.max}
            className={cn(eingabe, 'py-2.5')}
          />
        )}
      />
    </div>
  );

  const auswahl = (feld: string, label: string, optionen: { wert: string; label: string }[], hinweis?: string) => (
    <Rahmen
      id={id(feld)}
      label={label}
      hinweis={hinweis}
      fehler={f(feld)}
      kinder={(aria) => (
        <select {...aria} name={feld} defaultValue={w[feld] ?? ''} className={eingabe}>
          {optionen.map((o) => (
            <option key={o.wert} value={o.wert}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    />
  );

  const mitSprache = (feld: string, s: 'Tr' | 'En') =>
    t('formular.feldSprache', { feld: t(`formular.${feld}`), sprache: t(`formular.sprache.${s}`) });

  return (
    <form ref={formRef} action={absenden} onFocus={blick.beiFokus} className="schreibtisch flex flex-col gap-6" noValidate>
      <div ref={meldungRef} tabIndex={-1} className="outline-none">
        {zustand.fehler ? (
          <Meldung art="fehler">
            <p>{t(`fehler.${zustand.fehler}`)}</p>
            {fehlerListe.length ? (
              <ul className="mt-2 list-disc pl-5 font-normal">
                {fehlerListe.map((k) => (
                  <li key={k}>
                    <a href={`#${id(k)}`} className="text-fehler underline">
                      {bezeichnung(k)}: {t(`fehler.${fehler?.[k]}`)}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </Meldung>
        ) : null}
      </div>
      <input type="hidden" name="id" value={w.id ?? ''} />

      <div className="schreibtisch-platte">
        <fieldset disabled={nurLesen} className="flex min-w-0 flex-col gap-6">
          {nurLesen ? (
            <p>
              <Statusstern ton={veroeffentlicht ? 'gut' : 'offen'}>
                {t(veroeffentlicht ? 'status.veroeffentlicht' : 'status.entwurf')}
              </Statusstern>
            </p>
          ) : null}
          <Abschnitt
            blatt
            titel={t('formular.abschnittInhalt')}
            kinder={
              <>
                <div className="md:col-span-2">
                  {feldText('titelDe', t('formular.titel'), { pflicht: true, hinweis: t('formular.titelHinweis'), max: 120 })}
                </div>
                {feldBereich('inhaltDe', t('formular.inhalt'), {
                  pflicht: true,
                  hinweis: t('formular.inhaltHinweis'),
                  zeilen: 4,
                  max: 500,
                })}
                <div className="md:col-span-2">
                  {feldText('link', t('formular.link'), {
                    hinweis: t('formular.linkHinweis'),
                    platzhalter: t('formular.linkPlatzhalter'),
                    max: 500,
                  })}
                </div>
              </>
            }
          />

          <Abschnitt
            titel={t('formular.abschnittAnzeige')}
            kinder={
              <>
                {auswahl(
                  'prioritaet',
                  t('formular.prioritaet'),
                  PRIORITAETEN.map((p) => ({ wert: p, label: t(`prioritaet.${p}`) })),
                  t('formular.prioritaetHinweis'),
                )}
                {auswahl(
                  'organisation',
                  t('formular.organisation'),
                  organisationen,
                  organisationen.length < 5 ? t('formular.organisationHinweis') : undefined,
                )}
              </>
            }
          />

          <Abschnitt
            titel={t('formular.abschnittZeitraum')}
            kinder={
              <>
                {feldText('sichtbarAbDatum', t('formular.sichtbarAbDatum'), { typ: 'date', hinweis: t('formular.sichtbarAbHinweis') })}
                {feldText('sichtbarAbZeit', t('formular.sichtbarAbZeit'), { typ: 'time' })}
                {feldText('laeuftAbDatum', t('formular.laeuftAbDatum'), { typ: 'date', hinweis: t('formular.laeuftAbHinweis') })}
                {feldText('laeuftAbZeit', t('formular.laeuftAbZeit'), { typ: 'time' })}
                {nurLesen ? null : <Endwahl formRef={formRef} />}
              </>
            }
          />

          <details className="klapp klapp-gross" {...uebersetzung}>
            <summary className="font-display text-24 font-semibold">{t('formular.abschnittUebersetzungen')}</summary>
            <p className="mt-2 text-16 text-tinte-2">{t('formular.uebersetzungenHinweis')}</p>
            <div className="mt-4 grid gap-6 lg:grid-cols-2">
              {SPRACHEN.map((s) => (
                <fieldset key={s} className="flex flex-col gap-4">
                  <legend className="mb-2 font-bold">{t(`formular.sprache.${s}`)}</legend>
                  {feldText(`titel${s}`, mitSprache('titel', s), { max: 120 })}
                  {feldBereich(`inhalt${s}`, mitSprache('inhalt', s), { zeilen: 4, max: 500 })}
                </fieldset>
              ))}
            </div>
          </details>
        </fieldset>
        {nurLesen ? null : (
          <Vorschaublatt id={id('vorschau')}>
            <AnkuendigungVorschau formstand={formstand} anfang={w} woerter={woerter} sprache={blick.sprache} setze={blick.setze} />
          </Vorschaublatt>
        )}
      </div>

      {/* Steht direkt über dem Schalter der Leiste: Veröffentlichen kann einen Hinweis an alle Abonnierten auslösen */}
      {!nurLesen ? (
        <p id={id('status-hinweis')} className="max-w-text text-16 text-tinte-2">
          {t('formular.statusHinweis')}
        </p>
      ) : null}
      {!nurLesen ? (
        <SpeicherBalken
          stand={{ formstand, neu: modus === 'neu', laeuft, gespeichert: zustand.gespeichert, zuletzt, ansage: t('gespeichert') }}
          schalter={<StatusSchalter id={id('status')} wert={w.status ?? 'entwurf'} fehler={f('status')} hinweisId={id('status-hinweis')} />}
          vorschau={id('vorschau')}
        >
          <Speicherknopf laeuft={laeuft}>{modus === 'neu' ? t('formular.erstellen') : t('formular.speichern')}</Speicherknopf>
        </SpeicherBalken>
      ) : null}
    </form>
  );
}
