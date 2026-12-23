'use client';

import type { JSONContent } from '@tiptap/core';
import { Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useActionState, useEffect, useId, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { eingabe, Rahmen } from '@/components/verwaltung/Feld';
import { TitelEingabe } from '@/components/verwaltung/formularstand/TitelEingabe';
import { useFormstand } from '@/components/verwaltung/formularstand/useFormstand';
import { Klappe } from '@/components/verwaltung/Klappe';
import { Meldung } from '@/components/verwaltung/Meldung';
import { RichTextEditor } from '@/components/verwaltung/RichTextEditor';
import { SpeicherBalken, Speicherknopf } from '@/components/verwaltung/SpeicherBalken';
import { THEMEN } from '@/lib/validierung/formulare/newsletter';
import type { AusgabeZustand } from '@/server/actions/newsletter';

type Aktion = (vorher: AusgabeZustand, fd: FormData) => Promise<AusgabeZustand>;
type Texte = { De: JSONContent | null; Tr: JSONContent | null; En: JSONContent | null };
const SPRACHEN = ['Tr', 'En'] as const;

function dokument(roh: string | string[] | undefined, gespeichert: JSONContent | null): JSONContent | null {
  if (typeof roh !== 'string') return gespeichert;
  try {
    return roh ? (JSON.parse(roh) as JSONContent) : null;
  } catch {
    return gespeichert;
  }
}

/**
 * Formular „Newsletter-Ausgabe“ (AUFTRAG 3.10, ADR 0055): ein Brief, auf den die Themen als Briefmarken kommen. Betreff und Inhalt (Tiptap des Bestands) in Deutsch, Übersetzungen,
 * Themen. Speichert nur Entwürfe; der Versand ist ein eigener Schritt (`VersandFormular`).
 */
export function AusgabeFormular({
  aktion,
  startwerte,
  texte,
  modus,
  marken,
}: {
  aktion: Aktion;
  startwerte: Record<string, string | string[]>;
  texte: Texte;
  modus: 'neu' | 'bearbeiten';
  /** Motiv der Briefmarke je Thema, vom Server gezeichnet */
  marken: Record<(typeof THEMEN)[number], ReactNode>;
}) {
  const t = useTranslations('verwaltung.newsletter');
  const tv = useTranslations('verwaltung');
  const [zustand, absenden, laeuft] = useActionState(aktion, {});
  const w = zustand.werte ?? startwerte;
  const f = (feld: string) => (zustand.feldFehler?.[feld] ? t(`fehler.${zustand.feldFehler[feld]}`) : undefined);
  const basis = useId();
  const id = (feld: string) => `${basis}-${feld}`;
  const formRef = useRef<HTMLFormElement>(null);
  const formstand = useFormstand(formRef, zustand.gespeichert);
  const meldung = useRef<HTMLDivElement>(null);
  // Nur ein Fehler holt nach oben; nach dem Speichern bleibt man, wo man schreibt (der Stand steht in der Leiste)
  useEffect(() => {
    if (zustand.fehler) meldung.current?.focus();
  }, [zustand]);
  const fehlerListe = Object.keys(zustand.feldFehler ?? {});
  const name = (k: string) => {
    const b = k.replace(/(De|Tr|En)$/, '');
    const s = k.slice(b.length);
    const n = t(`formular.${b}`);
    return s && s !== 'De' ? t('formular.feldSprache', { feld: n, sprache: t(`formular.sprache.${s}`) }) : n;
  };
  const gewaehlt = new Set(Array.isArray(w.themen) ? w.themen : []);
  const betreff = (feld: string, pflicht = false) => (
    <Rahmen
      id={id(feld)}
      label={name(feld)}
      fehler={f(feld)}
      pflicht={pflicht ? tv('pflichtfeld') : undefined}
      kinder={(aria) => {
        const rest = { ...aria, name: feld, defaultValue: typeof w[feld] === 'string' ? w[feld] : '', maxLength: 150 };
        return feld === 'betreffDe' ? <TitelEingabe {...rest} /> : <input {...rest} className={eingabe} />;
      }}
    />
  );
  const editor = (feld: 'inhaltDe' | 'inhaltTr' | 'inhaltEn', hinweis?: string) => (
    <div id={id(feld)}>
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
    <form ref={formRef} action={absenden} className="flex flex-col gap-6" noValidate>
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
        ) : null}
      </div>
      {typeof startwerte.id === 'string' ? <input type="hidden" name="id" value={startwerte.id} /> : null}
      {/* Der Brief: oben rechts kleben die Marken (Themen), darunter Betreff und Text */}
      <div className="schreibblatt flex flex-col gap-8 max-md:-mx-4">
        <fieldset aria-describedby={id('themen-hinweis')} className="min-w-0">
          <legend className="float-left mb-1 w-full text-18 font-bold">{t('formular.abschnittThemen')}</legend>
          <p id={id('themen-hinweis')} className="clear-both max-w-text text-16 leading-snug text-tinte-2">
            {t('formular.themenHinweis')}
          </p>
          <div className="relative mt-3 flex gap-3 max-md:-mx-5 max-md:snap-x max-md:scroll-px-5 max-md:overflow-x-auto max-md:px-5 max-md:pb-2 md:grid md:grid-cols-4 md:gap-5">
            {THEMEN.map((thema) => (
              <div
                key={thema}
                className="group relative flex drop-shadow-[0_2px_3px_rgb(0_0_0/0.25)] has-focus-visible:outline-3 has-focus-visible:outline-offset-4 motion-safe:transition-transform motion-safe:duration-(--dauer-wechsel) has-checked:motion-safe:-rotate-2 max-md:w-46 max-md:shrink-0 max-md:snap-start"
              >
                <label className="sendemarke grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-2.5 gap-y-2 bg-gruen-50 has-checked:bg-lampe">
                  <span className="col-span-2 opacity-40 grayscale transition duration-(--dauer-wechsel) group-has-checked:opacity-100 group-has-checked:grayscale-0">
                    {marken[thema]}
                  </span>
                  <input
                    type="checkbox"
                    name="themen"
                    value={thema}
                    defaultChecked={gewaehlt.has(thema)}
                    className="size-5.5 shrink-0 accent-gruen-700 outline-none"
                  />
                  <span className="text-16 leading-tight font-bold">{t(`themen.${thema}`)}</span>
                </label>
              </div>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex min-w-0 flex-col gap-6">
          <legend className="sr-only">{t('formular.abschnittInhalt')}</legend>
          {betreff('betreffDe', true)}
          {editor('inhaltDe', t('formular.inhaltHinweis'))}
        </fieldset>
      </div>
      <Klappe
        titel={t('formular.abschnittUebersetzung')}
        kopfKlasse="min-h-14 font-display text-24"
        className="border-y-2 border-tinte py-1"
        open={fehlerListe.some((k) => /(Tr|En)$/.test(k)) || Boolean(texte.Tr || texte.En) || undefined}
      >
        <p className="text-16 text-tinte-2">{t('formular.uebersetzungHinweis')}</p>
        <div className="mt-4 mb-5 grid gap-8">
          {SPRACHEN.map((s) => (
            <fieldset key={s} className="flex min-w-0 flex-col gap-4">
              <legend className="mb-2 font-bold">{t(`formular.sprache.${s}`)}</legend>
              {betreff(`betreff${s}`)}
              {editor(`inhalt${s}`)}
            </fieldset>
          ))}
        </div>
      </Klappe>
      <SpeicherBalken stand={{ formstand, neu: modus === 'neu', laeuft, gespeichert: zustand.gespeichert, ansage: t('gespeichert') }}>
        <Speicherknopf laeuft={laeuft}>{modus === 'neu' ? t('formular.anlegen') : t('formular.speichern')}</Speicherknopf>
      </SpeicherBalken>
    </form>
  );
}

/** Versand mit ausdrücklicher Bestätigung (Haken), danach nur noch die Meldung. */
export function VersandFormular({ aktion, id: ausgabeId, empfaenger }: { aktion: Aktion; id: string; empfaenger: number }) {
  const t = useTranslations('verwaltung.newsletter');
  const [zustand, absenden, laeuft] = useActionState(aktion, {});
  const basis = useId();
  const meldung = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (zustand.fehler || zustand.versendet !== undefined) meldung.current?.focus();
  }, [zustand]);
  if (zustand.versendet !== undefined)
    return (
      <div ref={meldung} tabIndex={-1} className="outline-none">
        <Meldung art="erfolg">{t('versand.erfolg', { anzahl: zustand.versendet })}</Meldung>
      </div>
    );
  return (
    <form action={absenden} className="flex flex-col gap-4">
      <div ref={meldung} tabIndex={-1} className="outline-none">
        {zustand.fehler ? <Meldung art="fehler">{t(`fehler.${zustand.fehler}`)}</Meldung> : null}
      </div>
      <input type="hidden" name="id" value={ausgabeId} />
      <p className="max-w-text text-18">{t('versand.text', { anzahl: empfaenger })}</p>
      <label htmlFor={`${basis}-bestaetigt`} className="flex min-h-12 cursor-pointer items-center gap-3">
        <input
          id={`${basis}-bestaetigt`}
          type="checkbox"
          name="bestaetigt"
          value="ja"
          aria-invalid={zustand.feldFehler?.bestaetigt ? true : undefined}
          className="size-6 shrink-0 accent-gold"
        />
        <span className="font-bold">{t('versand.bestaetigt')}</span>
      </label>
      <div>
        <Button
          type="submit"
          size="lg"
          disabled={laeuft}
          className="bg-gold text-gruen-950 hover:bg-lampe hover:text-gruen-950 max-md:w-full"
        >
          <Send aria-hidden />
          {t('versand.senden')}
        </Button>
      </div>
    </form>
  );
}
