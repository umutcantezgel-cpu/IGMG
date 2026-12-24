'use client';

import '@/app/gestaltung/dienstwand.css';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ComponentProps, type ReactNode, useActionState, useEffect, useId, useRef, useState } from 'react';
import { Geraet, Geraetereihe } from '@/components/ehrenamt/Geraete';
import { eingabe, Rahmen } from '@/components/verwaltung/Feld';
import { Formulargriff } from '@/components/verwaltung/Formulargriff';
import { useOffen } from '@/components/verwaltung/formularstand/useOffen';
import { Meldung } from '@/components/verwaltung/Meldung';
import { type Abstand, ABSTAENDE, baueReihe, endetAmFolgetag, HOECHSTENS_IN_REIHE } from '@/lib/ehrenamt/reihe';
import { type DienstSymbol, symbolAus, SYMBOLE } from '@/lib/ehrenamt/symbole';
import { tagPlus } from '@/lib/lernen/termine';
import type { DienstZustand } from '@/server/actions/ehrenamt';

type Aktion = (vorher: DienstZustand, fd: FormData) => Promise<DienstZustand>;
export type TerminWahl = { wert: string; label: string };
const SPRACHEN = ['Tr', 'En'] as const;
const DATUM = /^\d{4}-\d{2}-\d{2}$/;
const ZEIT = /^\d{2}:\d{2}$/;
const alsTag = (d: string) =>
  new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));

function Abschnitt({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <fieldset className="formabschnitt">
      <legend>{titel}</legend>
      {children}
    </fieldset>
  );
}

/** Wahl zwischen wenigen Möglichkeiten: Karten mit echtem Radiofeld */
function Karten({
  id,
  name,
  wert,
  wahl,
  onWahl,
  beschreibung,
  className,
}: {
  id: string;
  name: string;
  wert: string;
  wahl: { wert: string; label: string; hinweis?: string }[];
  onWahl?: (wert: string) => void;
  beschreibung?: string;
  className: string;
}) {
  return (
    <div id={id} tabIndex={-1} aria-describedby={beschreibung} className={`grid gap-3 outline-none ${className}`}>
      {wahl.map((w) => (
        <label
          key={w.wert}
          className="flex min-h-14 cursor-pointer items-center gap-3 rounded-md border-2 border-rand bg-weiss px-4 py-3 has-checked:border-gruen-700 has-checked:bg-gruen-50"
        >
          <input
            type="radio"
            name={name}
            value={w.wert}
            defaultChecked={wert === w.wert}
            onChange={() => onWahl?.(w.wert)}
            className="size-5 shrink-0 accent-gruen-700"
          />
          <span className="flex min-w-0 flex-col">
            <span className="font-bold">{w.label}</span>
            {w.hinweis ? <span className="text-16 text-tinte-2">{w.hinweis}</span> : null}
          </span>
        </label>
      ))}
    </div>
  );
}

/**
 * Next hebt verlassene Seiten auf. Wer nach dem Anlegen wieder auf „Dienst anlegen“ tippt, soll ein frisches Blatt bekommen und nicht
 * das alte mit seiner Meldung; „Zurück“ im Browser zeigt weiter, was schon dastand.
 */
export function DienstFormular(p: ComponentProps<typeof Blatt>) {
  const { bfcacheId } = useRouter();
  return <Blatt key={bfcacheId} {...p} />;
}

/**
 * Formular „Dienst“ (Ehrenamt): Bild wählen, wann, wie viele, wie oft. Beim Anlegen zeigt die kleine Wand gleich, wie der Dienst
 * aussehen wird. Die Felder sind ungesteuert (nach dem Speichern gelten die zurückgegebenen Werte), der Zustand hier dient nur der
 * Vorschau. Ohne Skript geht alles, nur die Vorschau fehlt. Braucht den `Geraetevorrat` auf der Seite.
 */
function Blatt({
  aktion,
  startwerte,
  modus,
  worte,
  termine,
  folgende = 0,
}: {
  aktion: Aktion;
  startwerte: Record<string, string>;
  modus: 'neu' | 'bearbeiten';
  /** Wort je Bild, dasselbe wie öffentlich (`ehrenamt.symbol`) */
  worte: Record<DienstSymbol, string>;
  termine: TerminWahl[];
  /** Dienste derselben Reihe, die danach kommen */
  folgende?: number;
}) {
  const t = useTranslations('verwaltung.ehrenamt');
  const tv = useTranslations('verwaltung');
  const [zustand, absenden, laeuft] = useActionState(aktion, {});
  const w = zustand.werte ?? startwerte;
  const f = (feld: string) =>
    zustand.feldFehler?.[feld] ? t(`fehler.${zustand.feldFehler[feld]}`, { tag: zustand.fehlerTag ?? '' }) : undefined;
  const basis = useId();
  const id = (feld: string) => `${basis}-${feld}`;
  const meldung = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (zustand.fehler || zustand.gespeichert) meldung.current?.focus();
  }, [zustand]);
  const fehlerListe = Object.keys(zustand.feldFehler ?? {});
  const uebersetzung = useOffen(
    fehlerListe.some((k) => /(Tr|En)$/.test(k)),
    zustand,
  );

  const neu = modus === 'neu';
  const [symbol, setSymbol] = useState<DienstSymbol>(symbolAus(w.symbol));
  // Das Wort des Bildes steht als Titel da, bis jemand selbst etwas schreibt; ein geleertes Feld nimmt es wieder
  const [titelVonHand, setTitelVonHand] = useState(Boolean(startwerte.titelDe));
  const [zeit, setZeit] = useState({ datum: w.datum ?? '', von: w.von ?? '', bis: w.bis ?? '' });
  const [zahlen, setZahlen] = useState({ plaetze: w.plaetze ?? '', ohneKonto: w.ohneKonto ?? '' });
  const [abstand, setAbstand] = useState<Abstand>(ABSTAENDE.find((a) => a === w.abstand) ?? 'einmal');
  const [letzter, setLetzter] = useState(w.letzter ?? '');

  const zeitDa = ZEIT.test(zeit.von) && ZEIT.test(zeit.bis);
  const reihe =
    neu && zeitDa && DATUM.test(zeit.datum) && (abstand === 'einmal' || DATUM.test(letzter))
      ? baueReihe({ ...zeit, abstand, letzter })
      : null;
  const ende = reihe?.at(-1);
  // Ein Tag mehr hätte noch in die Reihe gepasst: Dann ist sie an der Obergrenze abgeschnitten
  const gekuerzt = reihe?.length === HOECHSTENS_IN_REIHE && ende && tagPlus(ende.datum, abstand === 'woche' ? 7 : 14) <= letzter;
  const plaetze = Math.min(30, Math.max(1, Number.parseInt(zahlen.plaetze, 10) || 1));
  const zugesagt = Math.min(plaetze, Math.max(0, Number.parseInt(zahlen.ohneKonto, 10) || 0));

  const waehleAbstand = (wert: string) => {
    const a = ABSTAENDE.find((x) => x === wert) ?? 'einmal';
    setAbstand(a);
    // Ein Vierteljahr als Vorschlag: zwölf Wochen
    if (a !== 'einmal' && !letzter && DATUM.test(zeit.datum)) setLetzter(tagPlus(zeit.datum, 77));
  };

  const feld = (
    name: string,
    label: string,
    opt: { pflicht?: boolean; hinweis?: ReactNode; typ?: string; max?: number; onWert?: (wert: string) => void } = {},
  ) => (
    <Rahmen
      id={id(name)}
      label={label}
      hinweis={opt.hinweis}
      fehler={f(name)}
      pflicht={opt.pflicht ? tv('pflichtfeld') : undefined}
      kinder={(aria) => (
        <input
          {...aria}
          name={name}
          type={opt.typ ?? 'text'}
          defaultValue={w[name] ?? ''}
          onChange={opt.onWert ? (e) => opt.onWert?.(e.currentTarget.value) : undefined}
          required={opt.pflicht}
          maxLength={opt.typ ? undefined : opt.max}
          {...(opt.typ === 'number' ? { min: name === 'plaetze' ? 1 : 0, max: 30, inputMode: 'numeric' as const } : {})}
          className={eingabe}
        />
      )}
    />
  );
  const beschreibung = (name: string, label: string, hinweis?: string) => (
    <Rahmen
      id={id(name)}
      label={label}
      hinweis={hinweis}
      fehler={f(name)}
      kinder={(aria) => (
        <textarea {...aria} name={name} defaultValue={w[name] ?? ''} maxLength={300} rows={3} className={`${eingabe} py-3 leading-snug`} />
      )}
    />
  );
  const mitSprache = (name: string, s: 'Tr' | 'En') =>
    t('formular.feldSprache', { feld: t(`formular.${name}`), sprache: t(`formular.sprache.${s}`) });
  const fehlerZeile = (name: string) =>
    f(name) ? (
      <p id={`${id(name)}-fehler`} className="font-bold text-fehler">
        {f(name)}
      </p>
    ) : null;

  return (
    <form action={absenden} className="flex max-w-5xl flex-col gap-6" noValidate>
      <div ref={meldung} tabIndex={-1} className="outline-none">
        {zustand.fehler ? (
          <Meldung art="fehler">
            <p>{t(`fehler.${zustand.fehler}`)}</p>
            {fehlerListe.length ? (
              <ul className="mt-2 list-disc pl-5 font-normal">
                {fehlerListe.map((k) => (
                  <li key={k}>
                    <a href={`#${id(k)}`} className="text-fehler underline">
                      {t(`formular.${k.replace(/(De|Tr|En)$/, '')}`)}: {f(k)}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </Meldung>
        ) : zustand.gespeichert ? (
          <Meldung art="erfolg">
            {t('gespeichert')}{' '}
            {zustand.bescheid
              ? t(zustand.bescheid.vorfuehrung ? 'bescheidVorfuehrung' : 'bescheid', { n: zustand.bescheid.personen })
              : null}
          </Meldung>
        ) : null}
      </div>
      {startwerte.id ? <input type="hidden" name="id" value={startwerte.id} /> : null}

      <Abschnitt titel={t('formular.was')}>
        <div className="flex flex-col gap-4">
          <div
            id={id('symbol')}
            role="radiogroup"
            aria-label={t('formular.symbol')}
            tabIndex={-1}
            className="dienst-wand grid grid-cols-3 outline-none sm:grid-cols-4 xl:grid-cols-7"
          >
            {SYMBOLE.map((s) => (
              <label key={s} className="dienst-wahl">
                <input
                  type="radio"
                  name="symbol"
                  value={s}
                  defaultChecked={symbolAus(w.symbol) === s}
                  onChange={() => setSymbol(s)}
                  // `click`, nicht `change`: Auch das schon gewählte erste Bild gibt sein Wort (Pfeiltasten lösen es ebenso aus)
                  onClick={(e) => {
                    const titel = e.currentTarget.form?.elements.namedItem('titelDe');
                    if (!titelVonHand && titel instanceof HTMLInputElement) titel.value = worte[s];
                  }}
                  className="sr-only"
                />
                <Geraet symbol={s} />
                <span className="dienst-wahlwort">{worte[s]}</span>
                <span aria-hidden className="dienst-wahlrahmen">
                  <span className="grid size-6 place-items-center bg-tinte text-weiss">
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                </span>
              </label>
            ))}
          </div>
          {fehlerZeile('symbol')}
          {feld('titelDe', t('formular.titel'), {
            pflicht: true,
            hinweis: t('formular.titelHinweis'),
            max: 80,
            onWert: (titel) => setTitelVonHand(titel.trim() !== ''),
          })}
          {beschreibung('beschreibungDe', t('formular.beschreibung'), t('formular.beschreibungHinweis'))}
          <details className="klapp" {...uebersetzung}>
            <summary className="min-h-12 text-18 font-bold">{t('formular.uebersetzungen')}</summary>
            <div className="mt-3 grid gap-6 lg:grid-cols-2">
              {SPRACHEN.map((s) => (
                <div key={s} className="flex flex-col gap-4">
                  {feld(`titel${s}`, mitSprache('titel', s), { max: 80 })}
                  {beschreibung(`beschreibung${s}`, mitSprache('beschreibung', s))}
                </div>
              ))}
            </div>
          </details>
        </div>
      </Abschnitt>

      <Abschnitt titel={t('formular.wann')}>
        <div className="grid gap-4 max-md:grid-cols-2 md:grid-cols-[2fr_1fr_1fr]">
          <div className="max-md:col-span-2">
            {feld('datum', t('formular.datum'), { pflicht: true, typ: 'date', onWert: (datum) => setZeit((z) => ({ ...z, datum })) })}
          </div>
          {feld('von', t('formular.von'), { pflicht: true, typ: 'time', onWert: (von) => setZeit((z) => ({ ...z, von })) })}
          {feld('bis', t('formular.bis'), {
            pflicht: true,
            typ: 'time',
            onWert: (bis) => setZeit((z) => ({ ...z, bis })),
            hinweis: zeitDa && endetAmFolgetag(zeit.von, zeit.bis) ? t('formular.folgetag') : undefined,
          })}
        </div>
      </Abschnitt>

      {neu ? (
        <Abschnitt titel={t('formular.wiederholen')}>
          <div className="dienst-wiederholen flex flex-col gap-4">
            <Karten
              id={id('abstand')}
              name="abstand"
              wert={w.abstand || 'einmal'}
              onWahl={waehleAbstand}
              wahl={ABSTAENDE.map((a) => ({ wert: a, label: t(`formular.abstandWahl.${a}`) }))}
              className="sm:grid-cols-3"
            />
            <div className="dienst-bis grid items-start gap-x-6 gap-y-3 md:grid-cols-2">
              <Rahmen
                id={id('letzter')}
                label={t('formular.letzter')}
                fehler={f('letzter')}
                kinder={(aria) => (
                  <input
                    {...aria}
                    name="letzter"
                    type="date"
                    value={letzter}
                    onChange={(e) => setLetzter(e.currentTarget.value)}
                    className={eingabe}
                  />
                )}
              />
              <p role="status" className="text-20 leading-snug font-bold md:pt-9">
                {reihe && ende && abstand !== 'einmal'
                  ? gekuerzt
                    ? t('formular.gekuerzt', { n: HOECHSTENS_IN_REIHE, tag: alsTag(ende.datum) })
                    : t('formular.ergibt', { n: reihe.length, tag: alsTag(ende.datum) })
                  : null}
              </p>
            </div>
          </div>
        </Abschnitt>
      ) : null}

      <Abschnitt titel={t('formular.wieViele')}>
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            {feld('plaetze', t('formular.plaetze'), {
              pflicht: true,
              typ: 'number',
              onWert: (n) => setZahlen((z) => ({ ...z, plaetze: n })),
            })}
            {feld('ohneKonto', t('formular.ohneKonto'), {
              typ: 'number',
              hinweis: t('formular.ohneKontoHinweis'),
              onWert: (n) => setZahlen((z) => ({ ...z, ohneKonto: n })),
            })}
          </div>
          {/* So hängt der Dienst später an der Wand; der Satz darunter sagt dasselbe */}
          {neu ? (
            <div className="dienst-wand p-4 md:p-6">
              <Geraetereihe symbol={symbol} plaetze={plaetze} vergeben={zugesagt} />
              <p className="mt-3 font-bold">{t('nochOffen', { n: plaetze - zugesagt })}</p>
            </div>
          ) : null}
          {termine.length ? (
            <Rahmen
              id={id('veranstaltungId')}
              label={t('formular.gehoertZu')}
              hinweis={t('formular.gehoertHinweis')}
              fehler={f('veranstaltungId')}
              kinder={(aria) => (
                <select {...aria} name="veranstaltungId" defaultValue={w.veranstaltungId ?? ''} className={eingabe}>
                  <option value="">{t('formular.keinTermin')}</option>
                  {termine.map((x) => (
                    <option key={x.wert} value={x.wert}>
                      {x.label}
                    </option>
                  ))}
                </select>
              )}
            />
          ) : null}
        </div>
      </Abschnitt>

      <Abschnitt titel={t('formular.sichtbar')}>
        <div className="flex flex-col gap-3">
          <Karten
            id={id('sichtbar')}
            name="sichtbar"
            wert={w.sichtbar || 'zeigen'}
            beschreibung={f('sichtbar') ? `${id('sichtbar')}-fehler` : undefined}
            wahl={[
              { wert: 'zeigen', label: t('formular.zeigen'), hinweis: t('formular.zeigenHinweis') },
              { wert: 'entwurf', label: t('formular.entwurf'), hinweis: t('formular.entwurfHinweis') },
            ]}
            className="sm:grid-cols-2"
          />
          {fehlerZeile('sichtbar')}
        </div>
      </Abschnitt>

      {folgende > 0 ? (
        <Abschnitt titel={t('formular.umfang')}>
          {/* Neu nach jedem Speichern: „alle folgenden“ gilt nur einmal, sonst träfe die nächste kleine Änderung wieder die ganze Reihe */}
          <Karten
            key={zustand.gespeichert}
            id={id('umfang')}
            name="umfang"
            wert={w.umfang || 'einer'}
            wahl={[
              { wert: 'einer', label: t('formular.einer') },
              { wert: 'folgende', label: t('formular.folgende', { n: folgende }), hinweis: t('formular.folgendeHinweis') },
            ]}
            className="sm:grid-cols-2"
          />
        </Abschnitt>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Formulargriff zustand={zustand} laeuft={laeuft} neu={neu}>
          {neu ? t('formular.anlegen', { n: reihe?.length ?? 1 }) : t('formular.speichern')}
        </Formulargriff>
      </div>
    </form>
  );
}
