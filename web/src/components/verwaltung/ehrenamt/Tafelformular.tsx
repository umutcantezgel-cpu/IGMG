'use client';

import '@/app/gestaltung/tafel.css';
import '@/app/gestaltung/tafeldecken.css';
import { CircleAlert, MessageCircle, Minus, Plus, RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ComponentProps, type ReactNode, useActionState, useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Tafelplatz, Tafeltuch, Teller, Tischkarte } from '@/components/ehrenamt/Tafelteile';
import { eingabe, Rahmen } from '@/components/verwaltung/Feld';
import { useFormstand } from '@/components/verwaltung/formularstand/useFormstand';
import { useOffen } from '@/components/verwaltung/formularstand/useOffen';
import { Meldung } from '@/components/verwaltung/Meldung';
import { SpeicherBalken, Speicherknopf } from '@/components/verwaltung/SpeicherBalken';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import {
  deckeVor,
  lagen,
  mindestens,
  muendliche,
  type Platz,
  raeumeAb,
  setzeMuendliche,
  stelleTeller,
  tellerIn,
  type Tisch,
  tischAus,
  type Vorschlag,
  VORSCHLAEGE,
  wendeTeller,
} from '@/lib/ehrenamt/decken';
import { HOECHSTENS_TELLER, type Speise, SPEISEN } from '@/lib/ehrenamt/symbole';
import { gleite } from '@/lib/gestaltung/gleiten';
import { ruhig } from '@/lib/gestaltung/takt';
import { speichereTafel } from '@/server/actions/tafel';
import type { TafelGedeck } from '@/server/queries/verwaltung/ehrenamt';

const SPRACHEN = ['Tr', 'En'] as const;
type Warum = 'weniger' | 'mehr' | 'voll';

/** Next hebt verlassene Seiten auf; wer wiederkommt, soll den gespeicherten Tisch sehen und nicht den von vorhin */
export function Tafelformular(p: ComponentProps<typeof Blatt>) {
  const { bfcacheId } = useRouter();
  return <Blatt key={bfcacheId} {...p} />;
}

/**
 * „Tafel decken“ (Welle 30): Je Speise eine Tischkarte mit Zähler, darunter die Teller. „+“ stellt einen hin, „−“ nimmt einen leeren
 * weg, ein Tipp auf einen leeren Teller merkt eine mündliche Zusage vor. Die Karte steht über den Tellern, damit die Knöpfe unter dem
 * Finger bleiben, wenn eine Reihe dazukommt. Für Tastatur und Vorlesen gibt es Zahlenfelder, dieselben tragen das Formular ohne
 * Skript; das für mündliche Zusagen zeigt sich erst im Fokus, sonst steht achtmal dasselbe da. Braucht den `Speisenvorrat` mit
 * allen Speisen auf der Seite.
 */
function Blatt({
  veranstaltungId,
  gedecke,
  hinweis,
  faelltAus,
  worte,
}: {
  veranstaltungId: string;
  gedecke: readonly TafelGedeck[];
  hinweis: Mehrsprachig | null;
  faelltAus: boolean;
  /** Wort je Speise, dasselbe wie öffentlich (`tafel.speise`) */
  worte: Record<Speise, string>;
}) {
  const t = useTranslations('verwaltung.tafel');
  const router = useRouter();
  const [zustand, absenden, laeuft] = useActionState(speichereTafel, {});
  const [tisch, setTisch] = useState(() => tischAus(gedecke));
  const [warum, setWarum] = useState<{ speise: Speise; art: Warum } | null>(null);
  /** Antwort, deren Fehler an der Karte schon behoben wird */
  const [behoben, setBehoben] = useState<unknown>(null);
  /** Runde, in der ein Vorschlag den Tisch gedeckt hat: Nur diese Teller kommen nacheinander */
  const [vorgeschlagen, setVorgeschlagen] = useState<number | null>(null);
  const formular = useRef<HTMLFormElement>(null);
  const tuch = useRef<HTMLUListElement>(null);
  const meldung = useRef<HTMLDivElement>(null);
  const kopf = useRef<HTMLHeadingElement>(null);
  const oben = useRef<HTMLDivElement>(null);
  const formstand = useFormstand(formular, zustand.gespeichert);
  const basis = useId();
  const id = (feld: string) => `${basis}-${feld}`;
  const uebersetzung = useOffen(false, zustand);

  const neu = !gedecke.length;
  const amAnfang = neu && !zustand.gespeichert;
  const zugesagt = (s: Speise) => gedecke.find((g) => g.speise === s)?.zusagen ?? 0;
  const alle = SPEISEN.flatMap((s) => lagen(tisch.plaetze[s], zugesagt(s)));
  const frei = alle.filter((l) => l === 'leer').length;

  // Ein Fehler an einer Speise führt an ihre Karte, jeder andere nach oben
  const amFeld = zustand.speise ? id(`teller-${zustand.speise}`) : null;
  useEffect(() => {
    if (!zustand.fehler) return;
    (amFeld ? document.getElementById(amFeld) : meldung.current)?.focus();
    // Inzwischen hat jemand zugesagt: Die Karten sollen den neuen Stand kennen
    if (zustand.fehler === 'wenigerAlsZugesagt') router.refresh();
  }, [zustand, amFeld, router]);

  const aendere = (speise: Speise, wie: (plaetze: readonly Platz[], runde: number) => readonly Platz[]) => {
    setWarum(null);
    if (zustand.speise === speise) setBehoben(zustand);
    gleite(tuch.current, () =>
      flushSync(() =>
        setTisch((alt) => {
          const runde = alt.runde + 1;
          return { runde, plaetze: { ...alt.plaetze, [speise]: wie(alt.plaetze[speise], runde) } };
        }),
      ),
    );
  };
  const wechsle = (wie: (alt: Tisch) => Tisch, vorschlag: boolean) => {
    gleite(oben.current, () => {
      const danach = wie(tisch);
      flushSync(() => {
        setTisch(danach);
        setVorgeschlagen(vorschlag ? danach.runde : null);
      });
      kopf.current?.focus({ preventScroll: true });
      const erster = vorschlag ? tuch.current?.querySelector('.deck-teller') : null;
      // Stünde schon der erste Teller hinter dem Speicherbalken, rollt die Seite hin: Man soll sehen, wie sich der Tisch deckt
      if (!erster || erster.getBoundingClientRect().bottom < innerHeight - 96) return;
      kopf.current?.scrollIntoView({ block: 'start', behavior: ruhig() ? 'instant' : 'smooth' });
      return false;
    });
  };

  return (
    <form ref={formular} action={absenden} className="flex min-w-0 flex-col gap-8" noValidate>
      <input type="hidden" name="veranstaltungId" value={veranstaltungId} />
      <section aria-labelledby="tafel-stand" className="flex min-w-0 flex-col gap-6">
        <div ref={oben} className="flex min-w-0 flex-col gap-4">
          <div ref={meldung} tabIndex={-1} className="outline-none empty:hidden">
            {zustand.fehler && !zustand.speise ? (
              <Meldung art="fehler">{t(`fehler.${zustand.fehler === 'leer' && !neu ? 'leerSchonDa' : zustand.fehler}`)}</Meldung>
            ) : null}
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-x-8">
              <h2
                ref={kopf}
                id="tafel-stand"
                tabIndex={-1}
                aria-live="polite"
                className="scroll-mt-4 text-30 leading-tight font-bold outline-none md:text-36"
              >
                {faelltAus
                  ? t('faelltAus')
                  : alle.length
                    ? t(frei === alle.length ? 'tisch.standFrei' : 'tisch.stand', { teller: alle.length, frei })
                    : t('tisch.leer')}
              </h2>
              {amAnfang && alle.length && vorgeschlagen ? (
                <button
                  type="button"
                  onClick={() => wechsle(raeumeAb, false)}
                  className="inline-flex min-h-12 druck cursor-pointer items-center gap-2 text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6"
                >
                  <RotateCcw aria-hidden className="size-5" />
                  {t('tisch.abraeumen')}
                </button>
              ) : null}
            </div>
            <p className="mt-1 text-18 text-pretty">
              {t('tisch.erklaerung')} <span className="deck-skript">{t('tisch.antippen')}</span>
            </p>
          </div>
          {amAnfang && !alle.length ? (
            <div data-gleitet="vorschlaege" role="group" aria-label={t('tisch.womit')} className="deck-skript flex flex-col gap-3">
              <p className="text-18 font-bold">{t('tisch.womit')}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {(Object.keys(VORSCHLAEGE) as Vorschlag[]).map((v) => (
                  <button key={v} type="button" onClick={() => wechsle((alt) => deckeVor(alt, v), true)} className="deck-vorschlag druck">
                    <span aria-hidden className="deck-vorschau">
                      {(Object.keys(VORSCHLAEGE[v]) as Speise[]).map((s) => (
                        <Teller key={s} speise={s} stand="voll" />
                      ))}
                    </span>
                    <span className="text-20 leading-tight font-bold">{t(`tisch.vorschlag.${v}`)}</span>
                    <span className="text-18">{t('tisch.teller', { n: tellerIn(v) })}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <Tafeltuch ref={tuch} data-aus={faelltAus || undefined} className="deck-tuch">
          {SPEISEN.map((s) => {
            const plaetze = tisch.plaetze[s];
            const konto = zugesagt(s);
            const lage = lagen(plaetze, konto);
            const mund = muendliche(plaetze);
            const min = mindestens(plaetze, konto);
            const leere = plaetze.length - min;
            const fehler = zustand.fehler && zustand.speise === s && behoben !== zustand ? t(`fehler.${zustand.fehler}`) : null;
            const grund = warum?.speise === s ? warum.art : null;
            const sage = (art: Warum) => setWarum({ speise: s, art });
            return (
              <Tafelplatz key={s} className="deck-platz">
                <Tischkarte data-gleitet={`karte-${s}`} data-leer={plaetze.length ? undefined : ''} className="deck-karte">
                  <label htmlFor={id(`teller-${s}`)} className="deck-name">
                    {/* Nur, solange unter der Karte noch kein Teller zeigt, was gemeint ist */}
                    {plaetze.length ? null : (
                      <span aria-hidden className="deck-bild">
                        <Teller speise={s} stand="voll" />
                      </span>
                    )}
                    <span className="min-w-0 wrap-anywhere hyphens-auto">
                      {worte[s]}
                      <span className="sr-only">, {t('karte.teller')}</span>
                    </span>
                  </label>
                  <div className="deck-zeile">
                    <Zaehler
                      id={id(`teller-${s}`)}
                      name={`teller-${s}`}
                      wert={plaetze.length}
                      min={min}
                      max={HOECHSTENS_TELLER}
                      onWert={(n) => aendere(s, (p, runde) => stelleTeller(p, n, konto, runde))}
                      onGrenze={(art) => (art === 'mehr' || min ? sage(art) : undefined)}
                      knoepfe={{ weniger: t('karte.weniger', { speise: worte[s] }), mehr: t('karte.mehr', { speise: worte[s] }) }}
                      beschreibung={id(`stand-${s}`)}
                      fehler={Boolean(fehler)}
                    />
                    <p id={id(`stand-${s}`)} className="deck-stand">
                      {!plaetze.length ? (
                        t('karte.nichts')
                      ) : !leere ? (
                        t('karte.alle')
                      ) : (
                        <>
                          {min ? <span>{t('karte.vergeben', { n: min })}, </span> : null}
                          <span>{t('karte.frei', { n: leere })}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <p role="status" className="deck-grund">
                    {fehler ? (
                      <>
                        <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
                        {fehler}
                      </>
                    ) : grund ? (
                      t(`karte.${grund === 'weniger' ? 'wenigerGehtNicht' : grund === 'mehr' ? 'mehrGehtNicht' : 'nichtsFrei'}`, {
                        n: grund === 'mehr' ? HOECHSTENS_TELLER : min,
                      })
                    ) : null}
                  </p>
                  <div className="deck-mund">
                    <label htmlFor={id(`ohne-${s}`)} className="font-bold">
                      <span className="sr-only">{worte[s]}: </span>
                      {t('karte.muendlich')}
                    </label>
                    <Zaehler
                      id={id(`ohne-${s}`)}
                      name={`ohne-${s}`}
                      wert={mund}
                      min={0}
                      max={plaetze.length - Math.min(konto, plaetze.length)}
                      onWert={(n) => aendere(s, (p) => setzeMuendliche(p, n, konto))}
                      onGrenze={(art) => (art === 'mehr' ? sage('voll') : undefined)}
                      beschreibung={id(`stand-${s}`)}
                    />
                  </div>
                </Tischkarte>
                {plaetze.length ? (
                  <span aria-hidden className="tafel-gedeck deck-gedeck" data-zahl={plaetze.length}>
                    {plaetze.map((p, i) => (
                      <button
                        key={p.id}
                        type="button"
                        tabIndex={-1}
                        disabled={lage[i] === 'konto'}
                        data-gleitet={`${s}-${p.id}`}
                        onClick={() => aendere(s, (alt) => wendeTeller(alt, p.id))}
                        className="deck-teller"
                      >
                        <Teller
                          speise={s}
                          stand={lage[i] === 'leer' ? 'leer' : 'voll'}
                          neu={vorgeschlagen !== null && p.runde === vorgeschlagen ? p.nr : undefined}
                        >
                          {lage[i] === 'muendlich' ? (
                            <span className="deck-gesagt">
                              <MessageCircle className="size-4" strokeWidth={2.5} />
                            </span>
                          ) : null}
                        </Teller>
                      </button>
                    ))}
                  </span>
                ) : null}
              </Tafelplatz>
            );
          })}
        </Tafeltuch>
      </section>

      <fieldset className="formabschnitt">
        <legend>{t('satz.titel')}</legend>
        <div className="flex flex-col gap-4">
          <Satz id={id('hinweisDe')} name="hinweisDe" label={t('satz.feld')} hinweis={t('satz.hinweis')} wert={hinweis?.de} />
          <details className="klapp" {...uebersetzung}>
            <summary className="min-h-12 text-18 font-bold">{t('satz.uebersetzungen')}</summary>
            <div className="mt-3 grid gap-6 lg:grid-cols-2">
              {SPRACHEN.map((s) => (
                <Satz
                  key={s}
                  id={id(`hinweis${s}`)}
                  name={`hinweis${s}`}
                  label={t(`satz.sprache.${s}`)}
                  wert={hinweis?.[s === 'Tr' ? 'tr' : 'en']}
                />
              ))}
            </div>
          </details>
        </div>
      </fieldset>

      <SpeicherBalken stand={{ formstand, neu, laeuft, gespeichert: zustand.gespeichert, ansage: t('gespeichert') }}>
        <Speicherknopf>{t('speichern')}</Speicherknopf>
      </SpeicherBalken>
    </form>
  );
}

function Satz({ id, name, label, hinweis, wert }: { id: string; name: string; label: string; hinweis?: ReactNode; wert?: string | null }) {
  return (
    <Rahmen
      id={id}
      label={label}
      hinweis={hinweis}
      kinder={(aria) => (
        <textarea {...aria} name={name} defaultValue={wert ?? ''} maxLength={200} rows={2} className={`${eingabe} py-3 leading-snug`} />
      )}
    />
  );
}

/**
 * Zahlenfeld, mit `knoepfe` zwischen − und +. Beim Tippen darf kurz etwas Unfertiges dastehen; beim Verlassen und vor dem Absenden mit
 * der Eingabetaste gilt wieder die letzte mögliche Zahl. An einer Grenze ruft es `onGrenze`, damit die Karte den Grund sagt.
 */
function Zaehler({
  wert,
  min,
  max,
  onWert,
  onGrenze,
  knoepfe,
  beschreibung,
  fehler = false,
  ...feld
}: {
  id: string;
  name: string;
  wert: number;
  min: number;
  max: number;
  onWert: (wert: number) => void;
  onGrenze: (art: 'weniger' | 'mehr') => void;
  knoepfe?: { weniger: string; mehr: string };
  beschreibung?: string;
  fehler?: boolean;
}) {
  const [roh, setRoh] = useState<string | null>(null);
  const nimm = (n: number) => {
    const passt = Math.max(min, Math.min(max, n));
    setRoh(null);
    if (passt !== wert) onWert(passt);
    if (passt !== n) onGrenze(n < min ? 'weniger' : 'mehr');
  };
  /** Was noch unfertig dasteht: zu viel oder zu wenig rückt an die Grenze, ein leeres Feld bekommt seine Zahl zurück */
  const beende = () => {
    if (roh === null) return;
    const n = Number.parseInt(roh, 10);
    if (Number.isNaN(n)) setRoh(null);
    else nimm(n);
  };
  const taste = (schritt: number, name: string, zeichen: ReactNode) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={name}
      data-grenze={wert + schritt < min || wert + schritt > max || undefined}
      onClick={() => nimm(wert + schritt)}
      className="deck-taste deck-skript druck"
    >
      {zeichen}
    </button>
  );
  const eingabefeld = (
    <input
      {...feld}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={roh ?? wert}
      aria-describedby={beschreibung}
      aria-invalid={fehler || undefined}
      onChange={(e) => {
        const n = Number.parseInt(e.currentTarget.value, 10);
        if (n >= min && n <= max) nimm(n);
        else setRoh(e.currentTarget.value);
      }}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={beende}
      onKeyDown={(e) => {
        if (e.key === 'Enter') flushSync(beende);
        // Am Anschlag bewegt der Browser nichts und sagt nichts
        else if (e.key === 'ArrowDown' && wert <= min) onGrenze('weniger');
        else if (e.key === 'ArrowUp' && wert >= max) onGrenze('mehr');
      }}
      className="deck-zahl"
    />
  );
  return knoepfe ? (
    <div className="deck-zaehler">
      {taste(-1, knoepfe.weniger, <Minus aria-hidden className="size-6" strokeWidth={2.5} />)}
      {eingabefeld}
      {taste(1, knoepfe.mehr, <Plus aria-hidden className="size-6" strokeWidth={2.5} />)}
    </div>
  ) : (
    eingabefeld
  );
}
