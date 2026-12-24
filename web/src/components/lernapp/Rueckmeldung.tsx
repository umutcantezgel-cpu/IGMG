'use client';

import { ArrowUp } from 'lucide-react';
import { type CSSProperties, Fragment, type RefObject, useEffect, useRef, useState } from 'react';
import type { Auswertung } from '@/lib/lernapp/aufgaben/schema';
import { abweichung } from './abweichung';
import { isoliert } from './InhaltText';
import { richtung, type SpielerTexte, type UiSprache } from './typen';

const STERN = 'M12 3.5 14.5 6H18v3.5l2.5 2.5-2.5 2.5V18h-3.5L12 20.5 9.5 18H6v-3.5L3.5 12 6 9.5V6h3.5z';

/** Achtstern, der sich von unten füllt (B-18; reduziert: sofort gefüllt). */
function Stern() {
  return (
    <svg aria-hidden viewBox="2.5 2.5 19 19" className="size-9 shrink-0 overflow-visible sm:size-11">
      <path d={STERN} className="fill-none stroke-weiss" strokeWidth={1} strokeLinejoin="round" />
      <path d={STERN} className="stern-fuellt fill-gold" />
    </svg>
  );
}

export type RueckmeldungProps = {
  auswertung: Auswertung | null;
  texte: SpielerTexte['spieler'];
  /** Sprache der angezeigten Lösung (`lang`/`dir`, isoliert in der Zeile) */
  loesungSprache: UiSprache | null;
  /** Geschriebene oder gelegte Antwort: In der Lösung ist unterstrichen, was daran anders war */
  eingabe?: string | null;
  /** Die Lösung ist die Begründung, die schon in der Aufgabe steht: Das Blatt wiederholt sie nicht und bleibt niedrig */
  loesungOben?: boolean;
  /** die Aufgabe kommt am Ende der Lektion noch einmal */
  wirdWiederholt: boolean;
  /** Meldung während der Aufgabe (z. B. Paare), in derselben Live-Region */
  meldung: string;
  /** Die Meldung gehört zum Überspringen: Sie steht über der nächsten Aufgabe, der Knopf bleibt frei */
  oben?: boolean;
  onWeiter: () => void;
  weiterRef: RefObject<HTMLButtonElement | null>;
  /** „Fehler melden“ (Schalter `lernapp_meldungen`, L3-06b): Knopf im Blatt, Hinweis (z. B. ohne Netz) in der Live-Region */
  melden?: { knopf: string; onMelden: () => void; hinweis: string };
  /** Knopf „Fehler melden“ (Fokus nach dem Schließen des Dialogs) */
  meldenRef?: RefObject<HTMLButtonElement | null>;
};

const sichtbareHinweise = (a: Auswertung) => a.hinweise.filter((h) => h !== 'leer');
const zeigeLoesung = (a: Auswertung) => Boolean(a.loesung) && (a.urteil !== 'richtig' || sichtbareHinweise(a).length > 0);

/** Text für die Live-Region: Urteil, Hinweise, Lösung, Wiederholung. */
export function ansage(a: Auswertung, texte: SpielerTexte['spieler'], wirdWiederholt: boolean): string {
  return [
    texte[a.urteil],
    ...sichtbareHinweise(a).map((h) => texte.hinweis[h]),
    zeigeLoesung(a) ? `${texte.loesung} ${isoliert(a.loesung ?? '')}` : '',
    wirdWiederholt ? texte.spaeter : '',
  ]
    .filter(Boolean)
    .join(' ');
}

const RAND = 12;
const ruhig = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rolle = (weg: number) => weg > 0 && window.scrollBy({ top: weg, behavior: ruhig() ? 'instant' : 'smooth' });
/** Begründung der Aufgabe (Wissenskurs, `Erklaerung.tsx`); ein Fach nur mit Quelle zählt nicht */
const begruendungVon = (blatt: HTMLElement) =>
  blatt.closest('.spieler')?.querySelector('.erklaerung > p:not([data-strittig])')?.closest<HTMLElement>('.erklaerung') ?? null;

/**
 * Was das Blatt verdeckt, muss man noch sehen. Im Wissenskurs hat die Begründung Vorrang: Ihre ersten Zeilen rollen über die
 * Oberkante, „Begründung lesen“ zeigt den Rest. Sonst rücken die gewählte und die richtige Platte darüber, höchstens so weit,
 * bis die obere der beiden am oberen Rand steht. Aufgaben mit vielen Platten (Zuordnen, Lesen) bleiben liegen.
 * Antwort: ob von der Begründung etwas verdeckt bleibt.
 */
function gibFrei(blatt: HTMLElement): boolean {
  const kante = window.innerHeight - blatt.offsetHeight;
  const begruendung = begruendungVon(blatt)?.getBoundingClientRect();
  const orte = [...(blatt.closest('.spieler')?.querySelectorAll('.platte-richtig, .platte-daneben') ?? [])].map((p) =>
    p.getBoundingClientRect(),
  );
  const viele = orte.length > 2;
  if (begruendung) {
    if (!viele) rolle(begruendung.top + Math.min(begruendung.height, 128) - kante);
    return begruendung.bottom > kante;
  }
  if (orte.length && !viele)
    rolle(Math.min(Math.max(...orte.map((o) => o.bottom)) + RAND - kante, Math.min(...orte.map((o) => o.top)) - RAND));
  return false;
}

/** Zur ganzen Begründung: unten bündig über dem Blatt, eine lange beginnt am oberen Rand; Vorlesehilfen lesen dort weiter */
function zeigeBegruendung(blatt: HTMLElement) {
  const b = begruendungVon(blatt);
  if (!b) return;
  const ort = b.getBoundingClientRect();
  rolle(Math.min(ort.bottom + RAND - (window.innerHeight - blatt.offsetHeight), ort.top - RAND));
  b.tabIndex = -1;
  b.focus({ preventScroll: true });
}

/**
 * Rückmeldeblatt (B-29): kommt von unten (24 px, Kurve „Eintritt“); bei „richtig“ und „Tippfehler“ füllt sich der
 * Achtstern, bei „noch nicht“ nur Farbe und Text ohne Bewegung (nur Deckkraft). Reduziert: nur Deckkraft. Der Fokus liegt
 * danach auf „Weiter“; das Blatt steht im Fluss am Ende des Spielers und verdeckt keinen Fokus.
 */
function Blatt({
  auswertung,
  texte,
  loesungSprache,
  eingabe,
  loesungOben,
  wirdWiederholt,
  onWeiter,
  weiterRef,
  melden,
  meldenRef,
  blattRef,
}: Omit<RueckmeldungProps, 'meldung' | 'auswertung' | 'oben'> & { auswertung: Auswertung; blattRef: RefObject<HTMLDivElement | null> }) {
  const [da, setDa] = useState(false);
  /** Von der Begründung liegt etwas unter dem Blatt */
  const [mehr, setMehr] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => {
      setDa(true);
      setMehr(blattRef.current ? gibFrei(blattRef.current) : false);
    });
    return () => cancelAnimationFrame(r);
  }, [blattRef]);
  const angenommen = auswertung.urteil !== 'falsch';
  const hinweise = sichtbareHinweise(auswertung);
  const farbe = angenommen ? 'blatt-richtig bg-gruen-700 text-weiss' : 'blatt-nochnicht bg-gold text-tinte';
  const lage = da ? 'translate-y-0 opacity-100' : angenommen ? 'translate-y-6 opacity-0 motion-reduce:translate-y-0' : 'opacity-0';
  return (
    <div
      ref={blattRef}
      className={`blatt flex flex-wrap items-end justify-between gap-x-8 gap-y-2.5 py-3 transition duration-(--dauer-wechsel) ease-eintritt sm:gap-y-4 sm:py-4 md:py-6 ${farbe} ${lage}`}
    >
      <div className="flex min-w-0 flex-1 basis-72 flex-col gap-0.5 sm:gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-6">
          <p className="flex items-center gap-3 font-display text-24 leading-ueberschrift font-bold sm:text-30 md:text-36">
            {angenommen ? <Stern /> : null}
            {texte[auswertung.urteil]}
          </p>
          {mehr ? (
            <button
              type="button"
              onClick={() => blattRef.current && zeigeBegruendung(blattRef.current)}
              className="inline-flex min-h-12 items-center gap-2 text-18 font-bold underline underline-offset-4 outline-current"
            >
              {texte.begruendungLesen}
              <ArrowUp aria-hidden className="size-5 shrink-0" strokeWidth={2.5} />
            </button>
          ) : null}
        </div>
        {hinweise.length ? (
          <ul className="flex list-disc flex-col gap-1 ps-6 text-18">
            {hinweise.map((h) => (
              <li key={h}>{texte.hinweis[h]}</li>
            ))}
          </ul>
        ) : null}
        {zeigeLoesung(auswertung) && !loesungOben ? (
          <p className="blatt-loesung text-18 md:text-20">
            {texte.loesung}{' '}
            <bdi lang={loesungSprache ?? undefined} dir={loesungSprache ? richtung(loesungSprache) : undefined} className="font-bold">
              {eingabe && loesungSprache
                ? abweichung(auswertung.loesung ?? '', eingabe, loesungSprache).map(({ wort, anders }, i) => (
                    <Fragment key={i}>
                      {i ? ' ' : null}
                      {anders ? <u className="decoration-3 underline-offset-4">{wort}</u> : wort}
                    </Fragment>
                  ))
                : auswertung.loesung}
            </bdi>
          </p>
        ) : null}
        {wirdWiederholt ? <p className="text-16">{texte.spaeter}</p> : null}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-3 max-sm:w-full">
        {melden ? (
          <button
            ref={meldenRef}
            type="button"
            onClick={melden.onMelden}
            className="min-h-12 font-bold underline underline-offset-4 outline-current"
          >
            {melden.knopf}
          </button>
        ) : null}
        <button
          ref={weiterRef}
          type="button"
          onClick={onWeiter}
          className={`min-h-14 shrink-0 druck rounded-pill px-12 text-20 font-bold whitespace-nowrap max-sm:grow max-sm:px-3 ${angenommen ? 'bg-weiss text-tinte outline-weiss hover:bg-gold' : 'bg-gruen-950 text-weiss hover:bg-gruen-800'}`}
          // Auf dem grünen Blatt bleibt der Knopf auch nachts hell
          data-taglicht={angenommen ? '' : undefined}
        >
          {texte.weiter}
        </button>
      </div>
      {melden?.hinweis ? (
        <p aria-hidden className="w-full text-16 font-bold">
          {melden.hinweis}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Rückmeldung mit der einen Live-Region des Spielers (KERN §8): Sie steht immer im DOM und trägt die Ansage nach dem
 * Prüfen bzw. die Meldung während der Aufgabe. Das sichtbare Blatt zeigt dasselbe mit „Weiter“.
 * Danach sinkt eine leere Fläche in seiner Farbe und Höhe weg (`blatt-geht`), während die nächste Aufgabe schon steht und bedienbar ist.
 */
export function Rueckmeldung({ auswertung, meldung, oben, onWeiter, ...rest }: RueckmeldungProps) {
  const blatt = useRef<HTMLDivElement>(null);
  const [geht, setGeht] = useState<{ hoehe: number; farbe: string } | null>(null);

  function weiter() {
    setGeht({
      hoehe: blatt.current?.offsetHeight ?? 0,
      farbe: auswertung?.urteil === 'falsch' ? 'blatt-nochnicht bg-gold' : 'blatt-richtig bg-gruen-700',
    });
    onWeiter();
  }

  return (
    <div className={`meldung ${!auswertung && meldung && oben ? 'meldung-oben' : ''}`}>
      <p role="status" className="sr-only">
        {auswertung ? rest.melden?.hinweis || ansage(auswertung, rest.texte, rest.wirdWiederholt) : meldung}
      </p>
      {auswertung ? (
        <Blatt
          key={`${auswertung.urteil}:${auswertung.loesung}:${auswertung.hinweise.join()}`}
          auswertung={auswertung}
          blattRef={blatt}
          onWeiter={weiter}
          {...rest}
        />
      ) : meldung ? (
        <p aria-hidden className="meldung-text">
          {meldung}
        </p>
      ) : null}
      {!auswertung && geht ? (
        <span
          aria-hidden
          className={`blatt-geht ${geht.farbe}`}
          style={{ '--hoehe': `${geht.hoehe}px` } as CSSProperties}
          onAnimationEnd={() => setGeht(null)}
        />
      ) : null}
    </div>
  );
}
