'use client';

import type { JSONContent } from '@tiptap/core';
import { Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useOffen } from '@/components/verwaltung/formularstand/useOffen';
import { Button } from '@/components/ui/button';
import { eingabe, Rahmen } from '@/components/verwaltung/Feld';
import { Meldung } from '@/components/verwaltung/Meldung';
import { RichTextEditor } from '@/components/verwaltung/RichTextEditor';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import { BESONDERE_ARTEN } from '@/lib/validierung/besonderer-tag';
import type { TagZustand } from '@/server/actions/besondere-tage';

type Aktion = (vorher: TagZustand, fd: FormData) => Promise<TagZustand>;
type Texte = { De: JSONContent | null; Tr: JSONContent | null; En: JSONContent | null };
const SPRACHEN = ['Tr', 'En'] as const;

function Abschnitt({ titel, kinder }: { titel: string; kinder: ReactNode }) {
  return (
    <fieldset className="formabschnitt">
      <legend>{titel}</legend>
      <div className="grid gap-4 md:grid-cols-2">{kinder}</div>
    </fieldset>
  );
}

const teil = (optionen: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-DE', { ...optionen, timeZone: 'UTC' });
const MONAT = teil({ month: 'long', year: 'numeric' });
const WOCHENTAG = teil({ weekday: 'long' });

/** Das Blatt des gewählten Tags, wie es im Kalender steht; blättert mit dem Datumsfeld um. Dekorativ, das Feld sagt dasselbe. */
function Tagesblatt({ datum }: { datum: string }) {
  const tag = /^\d{4}-\d{2}-\d{2}$/.test(datum) ? new Date(`${datum}T12:00:00Z`) : null;
  const gueltig = tag !== null && !Number.isNaN(tag.getTime()) && tag.getUTCFullYear() > 1900;
  return (
    <div
      aria-hidden
      className="kalenderblatt flex w-full flex-col items-center gap-1 self-start bg-weiss px-4 pt-7 pb-5 text-center shadow-s2 sm:w-56"
    >
      {gueltig ? (
        <>
          <span className="text-16 font-bold text-tinte-2">{MONAT.format(tag)}</span>
          <span key={datum} className="plan-rastet font-display text-anzeige-96 leading-none font-bold tabular-nums">
            {tag.getUTCDate()}
          </span>
          <span className="text-20 leading-tight font-bold">{WOCHENTAG.format(tag)}</span>
          <span suppressHydrationWarning className="text-16 text-tinte-2">
            {hijriText(datum, 'de-DE')}
          </span>
        </>
      ) : (
        <span className="py-14 font-display text-48 leading-none text-tinte-3">–</span>
      )}
    </div>
  );
}

/** JSON-Text aus dem Formular (nach einem Fehler) oder das gespeicherte Dokument als Startwert des Editors. */
function dokument(roh: string | undefined, gespeichert: JSONContent | null): JSONContent | null {
  if (roh === undefined) return gespeichert;
  try {
    return roh ? (JSON.parse(roh) as JSONContent) : null;
  } catch {
    return gespeichert;
  }
}

/**
 * Formular „Besonderer Tag“ (AUFTRAG 3.10, ADR 0030): Art und Datum, Titel, Beschreibung (Tiptap des Bestands),
 * Übersetzungen, religiöse Freigabe. Den Haken „bestätigt“ sieht nur, wer `religioes.freigeben` hat; der Server
 * prüft es erneut. Neben dem Datum liegt das Kalenderblatt des Tags (ADR 0055).
 */
export function BesondererTagFormular({
  aktion,
  startwerte,
  texte,
  modus,
  darfFreigeben,
}: {
  aktion: Aktion;
  startwerte: Record<string, string>;
  texte: Texte;
  modus: 'neu' | 'bearbeiten';
  darfFreigeben: boolean;
}) {
  const t = useTranslations('verwaltung.besondereTage');
  const tv = useTranslations('verwaltung');
  const [zustand, absenden, laeuft] = useActionState(aktion, {});
  const w = zustand.werte ?? startwerte;
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const f = (feld: string) => (zustand.feldFehler?.[feld] ? t(`fehler.${zustand.feldFehler[feld]}`) : undefined);
  const basis = useId();
  const id = (feld: string) => `${basis}-${feld}`;
  const meldung = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (zustand.fehler || zustand.gespeichert) meldung.current?.focus();
  }, [zustand]);
  const fehlerListe = Object.keys(zustand.feldFehler ?? {});
  const uebersetzung = useOffen(fehlerListe.some((k) => /(Tr|En)$/.test(k)) || Boolean(texte.Tr || texte.En), zustand);
  const name = (k: string) => {
    const b = k.replace(/(De|Tr|En)$/, '');
    const s = k.slice(b.length);
    const n = t(`formular.${b}`);
    return s && s !== 'De' ? t('formular.feldSprache', { feld: n, sprache: t(`formular.sprache.${s}`) }) : n;
  };

  const text = (feld: string, opt: { pflicht?: boolean; hinweis?: string; typ?: string; max?: number } = {}) => (
    <Rahmen
      id={id(feld)}
      label={name(feld)}
      hinweis={opt.hinweis}
      fehler={f(feld)}
      pflicht={opt.pflicht ? tv('pflichtfeld') : undefined}
      kinder={(aria) => (
        <input
          {...aria}
          name={feld}
          type={opt.typ ?? 'text'}
          defaultValue={w[feld] ?? ''}
          required={opt.pflicht}
          maxLength={opt.max}
          className={eingabe}
        />
      )}
    />
  );
  const editor = (feld: 'beschreibungDe' | 'beschreibungTr' | 'beschreibungEn', hinweis?: string) => (
    <div className="md:col-span-2" id={id(feld)}>
      <RichTextEditor
        name={feld}
        startwert={dokument(zustand.werte?.[feld], texte[feld.slice(-2) as keyof Texte])}
        label={name(feld)}
        hinweis={hinweis}
        fehler={f(feld)}
      />
    </div>
  );

  return (
    <form action={absenden} className="flex flex-col gap-6" noValidate>
      <div ref={meldung} tabIndex={-1} className="outline-none">
        {zustand.fehler ? (
          <Meldung art="fehler">
            <p>{t(`fehler.${zustand.fehler}`)}</p>
            {fehlerListe.length ? (
              <ul className="mt-2 list-disc pl-5 font-normal">
                {fehlerListe.map((k) => (
                  <li key={k}>
                    <a href={`#${id(k)}`} className="text-fehler underline">
                      {name(k)}: {f(k)}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </Meldung>
        ) : zustand.gespeichert ? (
          <Meldung art="erfolg">{t('gespeichert')}</Meldung>
        ) : null}
      </div>
      {startwerte.id ? <input type="hidden" name="id" value={startwerte.id} /> : null}
      <fieldset className="formabschnitt">
        <legend>{t('formular.abschnittTag')}</legend>
        <div className="grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
          <Tagesblatt datum={gewaehlt ?? w.datum ?? ''} />
          <div
            className="flex min-w-0 flex-col gap-4"
            onInput={(e) => {
              const feld = e.target;
              if (feld instanceof HTMLInputElement && feld.name === 'datum') setGewaehlt(feld.value);
            }}
          >
            <Rahmen
              id={id('art')}
              label={t('formular.art')}
              fehler={f('art')}
              kinder={(aria) => (
                <select {...aria} name="art" defaultValue={w.art ?? 'sonstiges'} className={eingabe}>
                  {BESONDERE_ARTEN.map((a) => (
                    <option key={a} value={a}>
                      {t(`art.${a}`)}
                    </option>
                  ))}
                </select>
              )}
            />
            {text('datum', { pflicht: true, typ: 'date', hinweis: t('formular.datumHinweis') })}
          </div>
        </div>
      </fieldset>
      <Abschnitt
        titel={t('formular.abschnittText')}
        kinder={
          <>
            <div className="md:col-span-2">{text('titelDe', { pflicht: true, max: 120 })}</div>
            {editor('beschreibungDe', t('formular.beschreibungHinweis'))}
          </>
        }
      />
      <details className="klapp klapp-gross" {...uebersetzung}>
        <summary className="font-display text-24 font-semibold">{t('formular.abschnittUebersetzung')}</summary>
        <div className="mt-4 grid gap-6">
          {SPRACHEN.map((s) => (
            <fieldset key={s} className="grid gap-4 md:grid-cols-2">
              <legend className="mb-2 font-bold">{t(`formular.sprache.${s}`)}</legend>
              <div className="md:col-span-2">{text(`titel${s}`, { max: 120 })}</div>
              {editor(`beschreibung${s}`)}
            </fieldset>
          ))}
        </div>
      </details>
      <fieldset className="formabschnitt">
        <legend>{t('formular.abschnittFreigabe')}</legend>
        {darfFreigeben ? (
          <div className="flex items-start gap-3">
            <input
              id={id('bestaetigen')}
              type="checkbox"
              name="bestaetigen"
              value="ja"
              defaultChecked={w.bestaetigen === 'ja'}
              aria-describedby={id('bestaetigen-hinweis')}
              className="mt-3 size-5.5 shrink-0 accent-gruen-700"
            />
            <div className="flex flex-col">
              <label htmlFor={id('bestaetigen')} className="flex min-h-12 cursor-pointer items-center font-bold">
                {t('formular.bestaetigen')}
              </label>
              <p id={id('bestaetigen-hinweis')} className="text-16 text-tinte-2">
                {t('formular.bestaetigenHinweis')}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-16 text-tinte-2">{t('formular.ohneFreigaberecht')}</div>
        )}
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={laeuft}>
          <Save aria-hidden />
          {modus === 'neu' ? t('formular.anlegen') : t('formular.speichern')}
        </Button>
      </div>
    </form>
  );
}
