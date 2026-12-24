'use client';

import '@/app/gestaltung/lernseiten.css';
import { ArrowDown, ArrowRight, Eye, EyeOff, RotateCcw, Search } from 'lucide-react';
import { type ReactNode, useDeferredValue, useEffect, useState } from 'react';
import { klassen } from '@/lib/klassen';
import { formatiere, type Ziffern, zahl } from '@/lib/lernapp/format';
import { type Oberflaeche, richtung, type RichtungId, zerlegeRichtung } from '@/lib/lernapp/kurse';
import { EINSTELLUNGEN_SCHLUESSEL, einstellungsSpeicher } from '@/lib/lernapp/oberflaeche/einstellungen';
import { STAND_GEAENDERT } from '@/lib/lernapp/oberflaeche/geraet';
import { ladeWortschatz, type Wort, type WortschatzKurs } from '@/lib/lernapp/oberflaeche/wortschatz';
import type de from '../../../../messages/lernapp/de.json';
import { LernStern } from '../Zeichen';
import { Schriftschrank, type SchriftschrankTexte } from './Schriftschrank';

type Texte = (typeof de)['wortschatz'];

/** Sterne je Stufe: Linie, Glasur, Gold – der Name der Stufe steht für Screenreader und in der Legende. */
const STERN = {
  1: { linie: true, klasse: 'text-gruen-700' },
  2: { linie: false, klasse: 'text-minze' },
  3: { linie: false, klasse: 'text-gold' },
} as const;

/** Der eine nächste Schritt neben den Zahlen */
const WEG =
  'inline-flex min-h-12 druck items-center gap-2 self-start rounded-pill bg-tinte px-6 text-18 font-bold text-weiss no-underline hover:bg-gruen-800 hover:text-weiss';

/** Suche ohne Groß-/Kleinschreibung, Akzente und Vokalzeichen (`İ`, `ş`, Ḥarakāt); `ı` zählt als `i`. */
const suchform = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ı', 'i');

/**
 * Insel „Wortschatz“ (PLAN §3.1, ADR 0055): die eigene Sammlung aus der lokalen Datenbank – je Sprachkurs die geübten
 * Wörter groß in ihrer Schrift, daneben ein Stern, der mit der Sicherheit Farbe bekommt. Was heute dran ist, steht als eigene
 * Gruppe zuerst (Welle 23). „Übersetzungen verdecken“ macht aus der Liste Karten zum Selbertesten; ein Tipp zeigt das Wort. Sätze
 * stehen zugeklappt darunter, kennengelernte arabische Buchstaben in ihrem Schrank (`Schriftschrank`). Ohne Konto, ohne
 * Vergleich, Zahlen statisch. `leer` (vom Server): Einladung mit den Kursen, solange es noch nichts gibt.
 */
export function WortschatzInsel({
  ui,
  texte: t,
  schrift,
  kurse,
  lernen,
  leer,
}: {
  ui: Oberflaeche;
  texte: Texte;
  /** Namen der arabischen Buchstaben und der Vermerk zum Schreibweg */
  schrift: Pick<SchriftschrankTexte, 'namen' | 'vorschlag'>;
  kurse: Partial<Record<RichtungId, { titel: string; text: string; wiederholen: string; lernpfad: string }>>;
  /** „Weiter lernen“: der Weg, wenn gerade nichts zu wiederholen ist */
  lernen: string;
  leer: ReactNode;
}) {
  const [stand, setStand] = useState<WortschatzKurs[] | null>(null);
  const [ziffern, setZiffern] = useState<Ziffern>('oestlich');
  const [wahl, setWahl] = useState<RichtungId | null>(null);
  const [verdeckt, setVerdeckt] = useState(false);
  const [suche, setSuche] = useState('');
  const begriff = useDeferredValue(suchform(suche.trim()));

  useEffect(() => {
    let aktiv = true;
    const laden = () =>
      void Promise.all([einstellungsSpeicher(ui).laden(), ladeWortschatz()])
        .then(([e, s]) => {
          if (!aktiv) return;
          setZiffern(e.ziffern);
          setStand(s);
        })
        .catch(() => aktiv && setStand([]));
    laden();
    window.addEventListener(STAND_GEAENDERT, laden);
    window.addEventListener(EINSTELLUNGEN_SCHLUESSEL, laden);
    return () => {
      aktiv = false;
      window.removeEventListener(STAND_GEAENDERT, laden);
      window.removeEventListener(EINSTELLUNGEN_SCHLUESSEL, laden);
    };
  }, [ui]);

  const kurs = stand?.find((k) => k.kurs === wahl) ?? stand?.[0];
  if (!stand || !kurs)
    return (
      <div className="flex flex-col gap-10">
        {/* wer schon gelernt hat, sieht den Satz für Neue nicht, solange das Gerät noch liest (`data-noch-offen`) */}
        <p
          data-noch-offen={stand ? undefined : ''}
          className="max-w-[26em] font-display text-24 leading-snug font-bold text-pretty md:text-36"
        >
          {t.leer}
        </p>
        {stand ? leer : null}
      </div>
    );

  const { ziel, ausgang } = zerlegeRichtung(kurs.kurs);
  // mit und ohne Artikel: „Generation“ und „die Generation“
  const passt = (w: Wort) =>
    !begriff || suchform(`${w.artikel ? `${w.artikel} ` : ''}${w.text}`).includes(begriff) || suchform(w.uebersetzung).includes(begriff);
  const woerter = kurs.woerter.filter(passt);
  const dran = woerter.filter((w) => w.faellig);
  const weitere = woerter.filter((w) => !w.faellig);
  const saetze = kurs.saetze.filter(passt).sort((a, b) => Number(b.faellig) - Number(a.faellig));
  const alle = [...kurs.woerter, ...kurs.saetze];
  const kennzahlen = [
    [t.woerter, kurs.woerter.length],
    [t.saetze, kurs.saetze.length],
    [t.sitzt, alle.filter((w) => w.stufe === 3).length],
  ] as const;
  const zeilen = (liste: Wort[], satz: boolean) => (
    // Neuer Schlüssel beim Verdecken: aufgedeckte Karten schließen sich wieder
    <ul
      key={String(verdeckt)}
      className={klassen('grid gap-x-8', satz ? 'pb-4 lg:grid-cols-2' : 'border-b-2 border-tinte sm:grid-cols-2 lg:grid-cols-3')}
    >
      {liste.map((w) => (
        <Zeile key={w.karte} wort={w} satz={satz} ziel={ziel} ausgang={ausgang} verdeckt={verdeckt} texte={t} />
      ))}
    </ul>
  );

  const schrank = kurs.buchstaben.length ? (
    <section id="wortschatz-schrank" aria-labelledby="wortschatz-buchstaben" className="flex scroll-mt-32 flex-col gap-4 md:gap-6">
      <h2 id="wortschatz-buchstaben" className="text-display-2 font-bold">
        {formatiere(t.buchstaben, { n: kurs.buchstaben.length }, ui, ziffern)}
      </h2>
      <div className="max-md:-mx-4">
        <Schriftschrank
          key={kurs.kurs}
          ui={ui}
          buchstaben={kurs.buchstaben}
          ueberschriftId="wortschatz-buchstaben"
          texte={{ ...t, ...schrift }}
        />
      </div>
    </section>
  ) : null;

  const kurswahl =
    stand.length > 1 ? (
      <div role="group" aria-label={t.kurswahl} className="flex flex-wrap gap-2">
        {stand.map((k) => (
          <button
            key={k.kurs}
            type="button"
            aria-pressed={k === kurs}
            onClick={() => setWahl(k.kurs)}
            className={klassen(
              'inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill border-2 border-tinte px-5 text-18 font-bold',
              k === kurs ? 'bg-tinte text-weiss' : 'bg-weiss text-tinte hover:bg-gruen-100',
            )}
          >
            {kurse[k.kurs]?.titel}
            <span className={klassen('font-normal', k === kurs ? 'text-gruen-100' : 'text-tinte-2')}>{kurse[k.kurs]?.text}</span>
          </button>
        ))}
      </div>
    ) : null;

  // Schrift-Vorkurs: Es gibt noch keine Wörter, aber schon Buchstaben – dann ist der Schrank die Sammlung
  if (schrank && !alle.length && !kurs.fehlt)
    return (
      <div className="flex flex-col gap-10">
        {kurswahl}
        {schrank}
        <a href={kurse[kurs.kurs]?.lernpfad} className={WEG}>
          {lernen}
          <ArrowRight aria-hidden className="size-5 rtl:rotate-180" />
        </a>
      </div>
    );

  return (
    <div className="flex flex-col gap-10">
      {kurswahl}
      {schrank ? (
        <a
          href="#wortschatz-schrank"
          className="inline-flex min-h-12 items-center gap-2 self-start text-20 font-bold text-gruen-800 underline decoration-2 underline-offset-6"
        >
          {formatiere(t.buchstaben, { n: kurs.buchstaben.length }, ui, ziffern)}
          <ArrowDown aria-hidden className="size-5" />
        </a>
      ) : null}

      <div className="grid gap-1.5 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <dl className="grid grid-cols-3 gap-4 bg-gruen-950 p-5 text-weiss md:p-8">
          {kennzahlen.map(([name, wert]) => (
            <div key={name} className="flex flex-col-reverse justify-end gap-2">
              <dt className="text-18 leading-tight font-bold">{name}</dt>
              <dd className="zeit text-display-1 leading-none text-gold">{zahl(wert, ui, ziffern)}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col justify-between gap-5 bg-minze p-5 text-tinte md:p-8">
          <p className="font-display text-24 leading-tight font-bold text-pretty">
            {!kurs.faellig && kurs.bereit
              ? formatiere(t.unsicher, { n: kurs.bereit }, ui, ziffern)
              : formatiere(t.faellig, { n: kurs.faellig }, ui, ziffern)}
          </p>
          {/* nur, wenn „Wiederholen“ auch Aufgaben hat (fällige oder noch unsichere Einträge) */}
          {kurs.bereit ? (
            <a href={kurse[kurs.kurs]?.wiederholen} className={WEG}>
              <RotateCcw aria-hidden className="size-5" />
              {t.wiederholen}
            </a>
          ) : (
            <a href={kurse[kurs.kurs]?.lernpfad} className={WEG}>
              {lernen}
              <ArrowRight aria-hidden className="size-5 rtl:rotate-180" />
            </a>
          )}
        </div>
      </div>

      <section aria-labelledby="wortschatz-woerter" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h2 id="wortschatz-woerter" className="text-display-2 font-bold">
            {t.woerter}
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-h-12 flex-1 items-center gap-2 rounded-pill border-2 border-tinte bg-weiss px-4 focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-gruen-950">
              <Search aria-hidden className="size-5 shrink-0" />
              <span className="sr-only">{t.suchen}</span>
              <input
                type="search"
                value={suche}
                onChange={(e) => setSuche(e.target.value)}
                placeholder={t.suchen}
                className="min-w-44 flex-1 bg-transparent text-18 outline-none placeholder:text-tinte-2"
              />
            </label>
            <button
              type="button"
              aria-pressed={verdeckt}
              onClick={() => setVerdeckt(!verdeckt)}
              className={klassen(
                'inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill border-2 border-tinte px-5 text-18 font-bold',
                verdeckt ? 'bg-gold text-tinte' : 'bg-weiss text-tinte hover:bg-gruen-100',
              )}
            >
              {verdeckt ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
              {t.verdecken}
            </button>
          </div>
        </div>
        <ul aria-label={t.legende} className="flex flex-wrap gap-x-6 gap-y-2 text-18">
          {([1, 2, 3] as const).map((s) => (
            <li key={s} className="flex items-center gap-2">
              <LernStern linie={STERN[s].linie} className={klassen('size-6', STERN[s].klasse)} />
              {t.stufe[s]}
            </li>
          ))}
        </ul>
        {woerter.length ? (
          <>
            {dran.length ? (
              <div className="flex flex-col gap-3">
                <h3 className="flex items-baseline gap-3 text-24 font-bold md:text-30">
                  {t.heuteDran}
                  <span className="zeit text-gruen-700">{zahl(dran.length, ui, ziffern)}</span>
                </h3>
                {zeilen(dran, false)}
              </div>
            ) : null}
            {weitere.length ? (
              <div className="flex flex-col gap-3">
                {dran.length ? <h3 className="text-24 font-bold md:text-30">{t.weitereWoerter}</h3> : null}
                {zeilen(weitere, false)}
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-20">{begriff ? t.nichts : t.nurSaetze}</p>
        )}
        <p aria-live="polite" className="sr-only">
          {begriff ? formatiere(t.treffer, { n: woerter.length + saetze.length }, ui, ziffern) : ''}
        </p>
      </section>

      {saetze.length ? (
        <details open={begriff ? true : undefined} className="border-y-2 border-tinte">
          <summary className="flex min-h-16 cursor-pointer items-center gap-3 text-24 font-bold">
            {t.saetze}
            <span className="zeit text-gruen-700">{zahl(saetze.length, ui, ziffern)}</span>
          </summary>
          {zeilen(saetze, true)}
        </details>
      ) : null}

      {schrank}

      <div className="flex max-w-einleitung flex-col gap-2 text-18 text-tinte-2">
        {kurs.fehlt ? <p>{formatiere(t.fehlt, { n: kurs.fehlt }, ui, ziffern)}</p> : null}
        {alle.some((w) => w.ungeprueft) ? <p>{t.ungeprueft}</p> : null}
      </div>
    </div>
  );
}

/**
 * Ein Wort: groß in seiner Schrift, darunter die Übersetzung – oder, verdeckt, ein Feld zum Aufdecken. Beide beginnen an derselben
 * Kante, der der Oberfläche; die Schrift läuft innerhalb (`bdi`) in ihrer eigenen Richtung. Ein deutscher Artikel steht leise davor.
 */
function Zeile({
  wort: w,
  satz,
  ziel,
  ausgang,
  verdeckt,
  texte: t,
}: {
  wort: Wort;
  satz: boolean;
  ziel: Oberflaeche;
  ausgang: Oberflaeche;
  verdeckt: boolean;
  texte: Texte;
}) {
  const [offen, setOffen] = useState(false);
  const stern = STERN[w.stufe];
  return (
    <li className="flex items-start gap-4 border-t-2 border-tinte py-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span
          className={klassen(
            'font-bold wrap-break-word',
            ziel === 'ar' ? 'font-arabic leading-relaxed font-normal' : 'font-display leading-tight',
            satz ? 'text-24' : ziel === 'ar' ? 'text-36' : 'text-30',
          )}
        >
          <bdi lang={ziel} dir={richtung(ziel)}>
            {w.artikel ? <span className="font-normal text-tinte-2">{w.artikel} </span> : null}
            {w.text}
          </bdi>
        </span>
        {verdeckt && !offen ? (
          <button
            type="button"
            onClick={() => setOffen(true)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-pill bg-gold px-4 text-18 font-bold text-tinte"
          >
            <Eye aria-hidden className="size-5" />
            {t.aufdecken}
            <span lang={ziel} className="sr-only">
              {w.text}
            </span>
          </button>
        ) : (
          <span className="text-18 text-pretty text-tinte-2">
            <bdi lang={ausgang} dir={richtung(ausgang)}>
              {w.uebersetzung}
            </bdi>
          </span>
        )}
        {/* Bei Wörtern sagt es die Überschrift der Gruppe */}
        {satz && w.faellig ? (
          <span className="mt-1 self-start rounded-pill bg-minze px-2.5 py-0.5 text-16 font-bold text-tinte">{t.dran}</span>
        ) : null}
      </div>
      <span className="shrink-0 pt-1">
        <LernStern linie={stern.linie} className={klassen('size-8', stern.klasse)} />
        <span className="sr-only">{t.stufe[w.stufe]}</span>
      </span>
    </li>
  );
}
