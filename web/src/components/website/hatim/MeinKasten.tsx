'use client';

import { ArrowRight, Check, Undo2 } from 'lucide-react';
import NextLink from 'next/link';
import { type MouseEvent, startTransition, useActionState, useOptimistic, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { gleite } from '@/lib/gestaltung/gleiten';
import { ruhig } from '@/lib/gestaltung/takt';
import { zeichenPfad } from '@/lib/hatim/steinzeichen';
import { type CuzTat, HOECHSTENS, type Kastenstand, nachTat } from '@/lib/hatim/tat';
import { klassen } from '@/lib/klassen';
import { schalteCuz, type CuzAntwort } from '@/server/actions/hatim-cuz';
import { Bett, Kasten, reihe } from './Kasten';
import { SCHIMMER } from './Perle';
import './eigener-cuz.css';

/** Fertige Sätze vom Server; „{nr}“ und „{anzahl}“ setzt der Baustein ein */
export type Kastenworte = Record<
  | 'uebernehmen'
  | 'lesen'
  | 'gelesen'
  | 'zurueckgeben'
  | 'ihre'
  | 'platz'
  | 'zeichen'
  | 'rueckgaengig'
  | 'zahlGelesen'
  | 'zahlVergeben'
  | 'zahlFrei'
  | 'standVergeben'
  | 'standGelesen'
  | 'cuz'
  | 'vonDreissig'
  | Nachricht,
  string
>;
type Nachricht = 'uebernommen' | 'gemeldet' | 'zurueckgegeben' | 'vergeben' | 'grenze' | 'geschlossen' | 'weg' | 'fehler';

const DANACH: Record<CuzTat, Nachricht> = {
  nimm: 'uebernommen',
  doch: 'uebernommen',
  gelesen: 'gemeldet',
  zurueck: 'zurueckgegeben',
};
/** So lange zählt ein zweiter Tipp noch als Doppeltipp: Unter dem Finger steht inzwischen ein anderer Knopf */
const RUHE = 600;
const TELEFON = '(width < 48rem)';

/** Reißt das Netz mitten im Tipp ab, bleibt der Kasten stehen und sagt es, statt dass die ganze Seite zur Fehlerseite wird */
const mitNetz = (vorher: CuzAntwort, fd: FormData): Promise<CuzAntwort> =>
  schalteCuz(vorher, fd).catch(() => ({ nr: vorher.nr + 1, ergebnis: 'fehler' }));

/** Das eigene Zeichen: eine dunkle Kerbe, darin die goldene Linie. `ritzt`: Es entsteht gerade, Strich für Strich. */
function Zeichen({ nr, ritzt, className }: { nr: number; ritzt?: boolean; className?: string }) {
  const d = zeichenPfad(nr);
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" className={klassen('cuz-zeichen', className)}>
      <g className="cuz-zeichen-ort">
        <path d={d} pathLength="1" transform="translate(0 3)" className={klassen('cuz-kerbe', ritzt && 'linie-zeichnet')} />
        <path d={d} pathLength="1" className={klassen('cuz-ritzung', ritzt && 'linie-zeichnet')} />
      </g>
    </svg>
  );
}

function nachrichtAus({ tat, ergebnis }: CuzAntwort): Nachricht | null {
  if (!ergebnis) return null;
  return ergebnis === 'ok' ? DANACH[tat ?? 'nimm'] : ergebnis;
}

/**
 * Der Cüz-Kasten einer Hatim zum Mitmachen („Mein Bereich“, Welle 26). Ein Tipp auf ein freies Bett nimmt den Cüz: Das eigene Zeichen
 * ritzt sich sofort hinein, noch bevor der Server antwortet; sagt er nein, gilt wieder, was er schickt. Die Handlungen dazu stehen
 * am Telefon auf einem Blatt über der festen Leiste (immer nur der gewählte Cüz), ab 768 px auf drei Plätzen unter dem Kasten. Alles
 * hängt an einem Formular und geht auch ohne Skript.
 */
export function MeinKasten({
  hatimId,
  offen,
  stand,
  zeichen,
  titelId,
  leseweg,
  worte,
}: {
  hatimId: string;
  offen: boolean;
  stand: Kastenstand;
  zeichen: number;
  titelId: string;
  /** Adresse eines Cüz im Koran-Leser mit „__NR__“ an der Stelle der Nummer */
  leseweg: string;
  worte: Kastenworte;
}) {
  // Ohne Skript schickt das Formular selbst ab, dafür muss an ihm die Server Action stehen
  const [vomFormular, sende] = useActionState(schalteCuz, { nr: 0 });
  const [vomTipp, schalte] = useActionState(mitNetz, { nr: 0 });
  const antwort = vomTipp.nr ? vomTipp : vomFormular;
  const [kasten, setzeVorab] = useOptimistic(stand, nachTat);
  const [wahl, setWahl] = useState<number | null>(null);
  /** Was zuletzt geschah; `nach` = Nummer der letzten Antwort davor */
  const [zuletzt, setZuletzt] = useState<{ was: Nachricht; cuz: number; nach: number } | null>(null);
  /** Was sich in dieser Sitzung bewegt hat: Nur das zeichnet sich, nicht schon Vorhandenes beim Laden */
  const [frisch, setFrisch] = useState<Readonly<Record<number, CuzTat>>>({});
  const uhr = useRef(0);
  const form = useRef<HTMLFormElement>(null);
  const blatt = useRef<HTMLDivElement>(null);
  const meldung = useRef<HTMLParagraphElement>(null);

  const satz = (s: string, nr: number) => s.replace('{nr}', String(nr));
  const eigene = kasten.eigene;
  const aktiv = wahl !== null && eigene.includes(wahl) ? wahl : (eigene[0] ?? null);
  const gelesen = kasten.teile.filter((s) => s === 'gelesen').length;
  const vergeben = kasten.teile.filter((s) => s === 'vergeben').length;

  const gilt = zuletzt && (antwort.nr <= zuletzt.nach || antwort.ergebnis === 'ok');
  const was = gilt ? zuletzt.was : nachrichtAus(antwort);
  const wovon = (gilt ? zuletzt.cuz : antwort.cuz) ?? 0;
  const rueckgaengig = was === 'gemeldet' && offen && kasten.geschafft.includes(wovon) ? wovon : null;

  function melde(was: Nachricht, cuz: number) {
    setZuletzt({ was, cuz, nach: antwort.nr });
  }

  /** Am Telefon liegt das Blatt über dem unteren Rand: Verdeckt es das Bett, um das es geht, rückt die Seite so weit hoch */
  function zeigeBett(cuz: number) {
    const [b, f] = [blatt.current, form.current];
    const bett = f?.querySelector(`[data-bett="${cuz}"]`);
    if (!b || !f || !bett || !matchMedia(TELEFON).matches) return;
    const fest = innerHeight - (Number.parseFloat(getComputedStyle(b).bottom) || 0);
    const oben = Math.min(fest, f.getBoundingClientRect().bottom) - b.offsetHeight;
    const weg = bett.getBoundingClientRect().bottom + 12 - oben;
    if (weg > 0) scrollBy({ top: weg, behavior: ruhig() ? 'instant' : 'smooth' });
  }

  /** Beim Klick, nicht beim Absenden: Der Knopf eines Betts wechselt mit dem Tipp seine Art, und React läse das Formular danach noch einmal */
  function tue(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    const knopf = e.currentTarget;
    if (!knopf.form) return;
    const [tat, zahl] = knopf.value.split('-') as [CuzTat, string];
    const cuz = Number(zahl);
    const jetzt = performance.now();
    if (tat !== 'nimm' && jetzt - uhr.current < RUHE) return;
    uhr.current = jetzt;
    if (!navigator.onLine) return melde('fehler', cuz);
    if (tat === 'nimm' && eigene.length >= HOECHSTENS) {
      melde('grenze', cuz);
      if (!ruhig()) blatt.current?.animate({ translate: ['0', '-0.5rem', '0.375rem', '0'] }, { duration: 320, easing: 'ease-out' });
      return;
    }
    const daten = new FormData(knopf.form, knopf);
    gleite(
      blatt.current,
      () =>
        flushSync(() => {
          startTransition(() => {
            setzeVorab({ tat, cuz });
            schalte(daten);
          });
          setFrisch((f) => ({ ...f, [cuz]: tat }));
          setWahl(cuz);
          melde(DANACH[tat], cuz);
        }),
      { abbild: false },
    );
    if (tat === 'nimm' || tat === 'doch') zeigeBett(cuz);
    // Der gedrückte Knopf ist mit dem Cüz verschwunden: Weiter geht es dort, wo steht, was geschehen ist
    if (tat !== 'nimm') meldung.current?.focus({ preventScroll: true });
  }

  function waehle(cuz: number) {
    flushSync(() => {
      setWahl(cuz);
      melde('uebernommen', cuz);
    });
    blatt.current?.querySelector<HTMLElement>(`[data-platz="${cuz}"] a`)?.focus({ preventScroll: matchMedia(TELEFON).matches });
  }

  return (
    <form ref={form} action={sende} className="cuz-mein">
      <input type="hidden" name="hatimId" value={hatimId} />
      <p className="cuz-zaehler">
        <span key={gelesen} className={klassen('zeit', Object.values(frisch).includes('gelesen') && 'cuz-zaehlt')}>
          {gelesen}/30
        </span>{' '}
        {worte.vonDreissig}
      </p>
      <div role="group" aria-labelledby={titelId}>
        <Kasten kennung={`mein-${hatimId}`}>
          {kasten.teile.map((s, i) => {
            const nr = i + 1;
            const liest = eigene.includes(nr);
            const eigen = liest || kasten.geschafft.includes(nr);
            const bett = (
              <Bett
                stand={s}
                kennung={`mein-${hatimId}`}
                nr={nr}
                className={klassen(eigen && 'cuz-eigen', frisch[nr] === 'gelesen' && s === 'gelesen' && 'cuz-frisch')}
                eigen={
                  eigen ? (
                    <>
                      {frisch[nr] === 'gelesen' && s === 'gelesen' ? (
                        <svg viewBox="-50 -50 100 100" aria-hidden="true">
                          {SCHIMMER.map((d, j) => (
                            <path key={j} d={d} className="cuz-glanz" style={{ animationDelay: `${200 + j * 110}ms` }} />
                          ))}
                        </svg>
                      ) : null}
                      <Zeichen nr={zeichen} ritzt={frisch[nr] === 'nimm'} />
                    </>
                  ) : undefined
                }
              />
            );
            const griff = offen && (s === 'frei' || liest);
            return (
              <li key={nr} data-bett={nr} style={reihe(i)}>
                {griff ? (
                  <button
                    type={liest ? 'button' : 'submit'}
                    name={liest ? undefined : 'wahl'}
                    value={liest ? undefined : `nimm-${nr}`}
                    onClick={liest ? () => waehle(nr) : tue}
                    aria-label={satz(liest ? worte.uebernommen : worte.uebernehmen, nr)}
                    className="cuz-weg-zum-lesen cuz-griff"
                  >
                    {bett}
                  </button>
                ) : (
                  <>
                    {bett}
                    <span className="sr-only">
                      {satz(eigen ? worte.gemeldet : `${worte.cuz}, ${s === 'gelesen' ? worte.standGelesen : worte.standVergeben}`, nr)}
                    </span>
                  </>
                )}
              </li>
            );
          })}
        </Kasten>
      </div>

      <div ref={blatt} className="cuz-blatt" data-leer={!eigene.length && !was ? '' : undefined} data-frisch={zuletzt ? '' : undefined}>
        <div className="cuz-ansage">
          <p ref={meldung} role="status" tabIndex={-1} className="text-20 leading-snug font-bold text-balance outline-offset-4">
            {was ? satz(worte[was], wovon) : aktiv ? <span className="md:hidden">{satz(worte.uebernommen, aktiv)}</span> : null}
          </p>
          {rueckgaengig ? (
            <button type="submit" name="wahl" value={`doch-${rueckgaengig}`} onClick={tue} className="cuz-leise">
              <Undo2 aria-hidden className="size-5 shrink-0" />
              {worte.rueckgaengig}
            </button>
          ) : null}
        </div>
        {offen ? (
          <ul aria-label={worte.ihre} data-leer={eigene.length ? undefined : ''} className="cuz-plaetze">
            {eigene.map((nr) => (
              <li key={nr} data-platz={nr} data-gleitet={`platz-${nr}`} data-aktiv={nr === aktiv || undefined} className="cuz-platz">
                <span className="cuz-platz-kopf cuz-perlmutt">
                  <Zeichen nr={zeichen} ritzt={frisch[nr] === 'nimm'} />
                  <span className="text-24 font-bold">{satz(worte.cuz, nr)}</span>
                </span>
                <NextLink
                  href={leseweg.replace('__NR__', String(nr))}
                  prefetch={false}
                  className="cuz-lesen druck rounded-pill bg-gruen-950 px-4 text-weiss hover:bg-gruen-800"
                >
                  {satz(worte.lesen, nr)}
                  <ArrowRight aria-hidden className="size-5 shrink-0" />
                </NextLink>
                <button
                  type="submit"
                  name="wahl"
                  value={`gelesen-${nr}`}
                  onClick={tue}
                  aria-label={`${worte.gelesen}: ${satz(worte.cuz, nr)}`}
                  className="cuz-fertig druck rounded-pill border-2 border-gruen-950 px-4 text-gruen-950 hover:bg-gruen-950 hover:text-weiss"
                >
                  <Check aria-hidden strokeWidth={3} className="size-5 shrink-0" />
                  {worte.gelesen}
                </button>
                <button
                  type="submit"
                  name="wahl"
                  value={`zurueck-${nr}`}
                  onClick={tue}
                  aria-label={`${worte.zurueckgeben}: ${satz(worte.cuz, nr)}`}
                  className="cuz-leise"
                >
                  {worte.zurueckgeben}
                </button>
              </li>
            ))}
            {Array.from({ length: Math.max(0, HOECHSTENS - eigene.length) }, (_, i) => (
              <li key={`leer-${i}`} aria-hidden className="cuz-platz cuz-platz-leer">
                {worte.platz}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <ul className="cuz-legende">
        {(
          [
            ['frei', worte.zahlFrei, 30 - gelesen - vergeben],
            ['vergeben', worte.zahlVergeben, vergeben],
            ['gelesen', worte.zahlGelesen, gelesen],
          ] as const
        ).map(([s, text, anzahl]) => (
          <li key={s}>
            <span aria-hidden className="cuz-probe cuz-perlmutt">
              <Bett stand={s} kennung={`mein-${hatimId}`} />
            </span>
            {text.replace('{anzahl}', String(anzahl))}
          </li>
        ))}
        <li>
          <span aria-hidden className="cuz-probe cuz-perlmutt">
            <Bett stand="vergeben" kennung={`mein-${hatimId}`} className="cuz-eigen" eigen={<Zeichen nr={zeichen} />} />
          </span>
          {worte.zeichen}
        </li>
      </ul>
    </form>
  );
}
