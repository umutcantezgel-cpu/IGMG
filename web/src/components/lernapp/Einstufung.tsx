'use client';

import {
  Component,
  type ComponentType,
  type FormEvent,
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { bereiteLexikon, type Lexikon } from '@/lib/lernapp/abgleich/vergleichsform';
import { brauchtHoeren } from '@/lib/lernapp/aufgaben/hilfen';
import type { Antwort, AufgabenTyp, Auswertung, ImplementierterTyp } from '@/lib/lernapp/aufgaben/schema';
import {
  beantworte,
  bedarf,
  beende,
  type EinstufungsErgebnis,
  type EinstufungsStand,
  ergebnis,
  type Kandidat,
  starteEinstufung,
  waehle,
} from '@/lib/lernapp/engine/einstufung';
import { formatiere, type Werte, type Ziffern } from '@/lib/lernapp/format';
import type { Sprache, Stufe } from '@/lib/lernapp/kurse';
import { eingabeText } from './abweichung';
import { anweisung, loesungSprache, mitPruefen } from './uebungskopf';
import { AUFGABEN_LADER, bewerterFuer, fuerLazy, ladeTyp } from './aufgaben/lader';
import { Fortschrittsleiste } from './Fortschrittsleiste';
import { Rueckmeldung } from './Rueckmeldung';
import { Stufentor } from './Stufentor';
import { useAufgabenTasten } from './tasten';
import { type AufgabenProps, type SpielerOptionen, type SpielerTexte, STANDARD_OPTIONEN, type UiSprache } from './typen';

export type EinstufungTexte = {
  titel: string;
  text: string;
  bald: string;
  hinweis: string;
  start: string;
  laedt: string;
  nichtVerfuegbar: string;
  fortschritt: string;
  aufgabeVon: string;
  weissNicht: string;
  ergebnisTitel: string;
  ergebnisStufe: string;
  jeStufe: string;
  ergebnisText: string;
  einsteigen: string;
  leichter: string;
  gespeichert: string;
};

/** Aufgaben einer Stufe aus den Paketen (lädt die Insel; mit den Kurswörtern für den Lexikonschutz). */
export type KandidatenQuelle = (stufe: Stufe) => Promise<{ kandidaten: Kandidat[]; lexikon: string[] }>;

export type EinstufungProps = {
  kurs: string;
  /** Stufen des Kurses aufsteigend (Kursverzeichnis) */
  stufen: readonly Stufe[];
  einheiten: readonly { schluessel: string; stufe: Stufe }[];
  zielsprache: Sprache;
  ladeKandidaten: KandidatenQuelle;
  texte: EinstufungTexte;
  spielerTexte: SpielerTexte;
  sprache: UiSprache;
  ziffern: Ziffern;
  /** Einstellungen „Hörübungen aus“ usw. (für die Übungen; die Bank filtert Hörübungen schon in der Insel) */
  optionen?: SpielerOptionen;
  /** Ergebnis speichern (Ereignis `einstufung`); `null` ohne beantwortete Aufgabe */
  onFertig: (e: EinstufungsErgebnis | null) => void;
  /** Ergebnisansicht (Vorschlag, Links) */
  ergebnisAnsicht: (e: EinstufungsErgebnis | null) => ReactNode;
  /** Aufschrift der Tore */
  stufenNamen: Record<Stufe, string>;
};

type Komponenten = { [T in ImplementierterTyp]: ComponentType<AufgabenProps<T>> };
const erzeugeKomponenten = (): Komponenten =>
  Object.fromEntries(
    (Object.keys(AUFGABEN_LADER) as ImplementierterTyp[]).map((t) => [t, lazy(() => fuerLazy(t))]),
  ) as unknown as Komponenten;

/** Fängt einen fehlgeschlagenen Chunk-Abruf (ohne Netz) ab. */
class Grenze extends Component<{ ersatz: ReactNode; children: ReactNode }, { fehler: boolean }> {
  state = { fehler: false };
  static getDerivedStateFromError() {
    return { fehler: true };
  }
  render() {
    return this.state.fehler ? this.props.ersatz : this.props.children;
  }
}

/** Beide in einer Reihe; bei großer Schrift untereinander, nie mitten im Wort getrennt */
const PRUEFEN =
  'min-h-14 druck rounded-pill bg-gruen-950 px-3 text-20 font-bold whitespace-nowrap text-weiss hover:bg-gruen-800 disabled:bg-linie disabled:text-tinte-2 sm:px-12';
const WEISS_NICHT =
  'min-h-14 druck rounded-pill border-2 border-gruen-950 bg-weiss px-3 text-18 font-bold whitespace-nowrap text-gruen-950 hover:bg-gruen-950 hover:text-weiss sm:px-8 sm:text-20';

type Phase = 'laedt' | 'frage' | 'rueckmeldung' | 'fertig' | 'fehlt';

/**
 * Einstufungstest (ADR 0043 Nr. 6, PLAN §3.1): Aufgaben aus den Paketen des Kurses, adaptiv nach `engine/einstufung.ts`,
 * ganz auf dem Gerät. Bedienung wie im Spieler – dieselben Übungs-Chunks samt Bewertung (`lader.ts`), Fokus nach dem Prüfen
 * auf „Weiter“, eine Live-Region (Rückmeldeblatt, B-29), Lektionsleiste (B-28) –, aber ohne Wiederholung falscher Aufgaben,
 * ohne Karten-Bewertung und ohne XP. „Weiß ich nicht“ geht ohne Rückmeldung weiter. Keine Zeitgrenze; abbrechen geht jederzeit
 * über die Navigation.
 */
export function Einstufung({
  kurs,
  stufen,
  einheiten,
  zielsprache,
  ladeKandidaten,
  texte,
  spielerTexte,
  sprache,
  ziffern,
  optionen = STANDARD_OPTIONEN,
  onFertig,
  ergebnisAnsicht,
  stufenNamen,
}: EinstufungProps) {
  const id = useId();
  const [st, setSt] = useState<EinstufungsStand>(() => starteEinstufung(kurs, stufen));
  const [phase, setPhase] = useState<Phase>('laedt');
  /** Wievielte gezeigte Aufgabe: ab der zweiten kommt nur der neue Inhalt (`aufgabe-folgt`) */
  const [folge, setFolge] = useState(0);
  const [aktuell, setAktuell] = useState<Kandidat | null>(null);
  const [antwort, setAntwort] = useState<Antwort | null>(null);
  const [auswertung, setAuswertung] = useState<Auswertung | null>(null);
  const [meldung, setMeldung] = useState('');
  /** Meldung vom Überspringen (steht über der nächsten Aufgabe) */
  const [sprung, setSprung] = useState('');
  // Hörübung, deren Ton auf dem Gerät nicht spielt: nur „Überspringen“, kein „Prüfen“
  const [nurWeiter, setNurWeiter] = useState(false);
  const [komponenten] = useState(erzeugeKomponenten);
  const bank = useRef<Kandidat[]>([]);
  const geladen = useRef(new Set<Stufe>());
  const woerter = useRef(new Set<string>());
  const [lexikon, setLexikon] = useState<Lexikon | undefined>(undefined);
  const titel = useRef<HTMLHeadingElement>(null);
  const formular = useRef<HTMLFormElement>(null);
  useAufgabenTasten(formular, phase === 'frage');
  const weiterKnopf = useRef<HTMLButtonElement>(null);
  const gemeldet = useRef(false);
  const f = (vorlage: string, werte?: Werte) => formatiere(vorlage, werte, sprache, ziffern);

  // nächste Aufgabe: Stufe bei Bedarf laden (Pakete, Zod in der Insel), Übungs-Chunk samt Bewertung holen
  useEffect(() => {
    if (phase !== 'laedt') return;
    let aktiv = true;
    async function naechste() {
      const stufe = bedarf(st);
      if (stufe && !geladen.current.has(stufe)) {
        const neu = await ladeKandidaten(stufe);
        geladen.current.add(stufe);
        bank.current = [...bank.current, ...neu.kandidaten];
        const vorher = woerter.current.size;
        for (const w of neu.lexikon) woerter.current.add(w);
        if (woerter.current.size !== vorher && aktiv) setLexikon(bereiteLexikon([...woerter.current], zielsprache));
      }
      const k = waehle(st, bank.current);
      if (!aktiv) return;
      if (!k) {
        setSt(beende(st));
        setPhase('fertig');
        return;
      }
      await ladeTyp(k.aufgabe.typ as ImplementierterTyp);
      if (!aktiv) return;
      setAktuell(k);
      setAntwort(null);
      setAuswertung(null);
      setNurWeiter(false);
      setFolge((n) => n + 1);
      setPhase('frage');
    }
    naechste().catch(() => aktiv && setPhase('fehlt'));
    return () => {
      aktiv = false;
    };
  }, [phase, st, ladeKandidaten, zielsprache]);

  const fertig = phase === 'fertig';
  const e = useMemo(() => (fertig ? ergebnis(st, einheiten) : null), [fertig, st, einheiten]);
  useEffect(() => {
    if (!fertig || gemeldet.current) return;
    gemeldet.current = true;
    onFertig(e);
  }, [fertig, e, onFertig]);

  // Fokus wie im Spieler: nach dem Prüfen auf „Weiter“ (das Blatt haftet unten, also ohne Rollen); jede Aufgabe, auch die erste
  // („Test beginnen“ ist weg), und das Ergebnis beginnen oben mit der Überschrift im Fokus
  useEffect(() => {
    if (phase === 'rueckmeldung') weiterKnopf.current?.focus({ preventScroll: true });
    else if (phase === 'frage' || phase === 'fertig') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      titel.current?.focus({ preventScroll: true });
    }
  }, [phase, folge]);

  const gibAb = useCallback(
    (x: Antwort) => {
      const bewerte = aktuell && bewerterFuer(aktuell.aufgabe.typ);
      if (phase !== 'frage' || !aktuell || !bewerte) return;
      const a = bewerte(aktuell.aufgabe, x, { lexikon });
      setAuswertung(a);
      setSt((alt) => beantworte(alt, aktuell, a.urteil));
      setMeldung('');
      setPhase('rueckmeldung');
    },
    [aktuell, lexikon, phase],
  );

  function absenden(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (antwort) gibAb(antwort);
  }

  /** „Weiß ich nicht“: zählt wie falsch, ohne Rückmeldeblatt gleich weiter */
  function weissNicht() {
    if (phase !== 'frage' || !aktuell) return;
    const neu = beantworte(st, aktuell, 'falsch');
    setSt(neu);
    setMeldung('');
    setPhase(neu.fertig ? 'fertig' : 'laedt');
  }

  function weiter() {
    setMeldung('');
    setPhase(st.fertig ? 'fertig' : 'laedt');
  }

  // Hörübung ohne Ton oder Hören nicht möglich: ohne Wertung weiter (zählt nicht, KERN 4.0 §4); mit `typen` fallen auch
  // alle übrigen Aufgaben dieser Typen weg, mit `hoeren` alle, die Hören brauchen („Ich kann gerade nicht hören“)
  function ueberspringe({
    typen = [],
    hoeren = false,
    meldung: m,
  }: { typen?: readonly AufgabenTyp[]; hoeren?: boolean; meldung?: string } = {}) {
    if (phase !== 'frage' || !aktuell) return;
    bank.current = bank.current.filter((k) => k !== aktuell && !typen.includes(k.aufgabe.typ) && !(hoeren && brauchtHoeren(k.aufgabe)));
    setMeldung(m ?? '');
    setSprung(m ?? '');
    setPhase('laedt');
  }

  if (phase === 'fehlt')
    return (
      <p role="status" className="text-18 text-tinte-2">
        {texte.nichtVerfuegbar}
      </p>
    );
  if (fertig) {
    return (
      <section aria-labelledby={`${id}-fertig`} className="vorhof">
        <div className="flex flex-col items-start gap-5">
          <h2
            id={`${id}-fertig`}
            ref={titel}
            tabIndex={-1}
            className="scroll-mt-28 text-display-1 leading-none font-bold text-balance outline-none"
          >
            {texte.ergebnisTitel}
          </h2>
          {ergebnisAnsicht(e)}
        </div>
        <div className="mx-auto w-full max-w-md">
          <Stufentor stufen={stufen} namen={stufenNamen} ziel={e?.stufe} />
        </div>
      </section>
    );
  }

  // Bis die nächste Aufgabe geladen ist, bleibt die gelöste (gesperrt) stehen: kein leeres Bild zwischen zwei Aufgaben
  const aufgabe = aktuell?.aufgabe;
  const hier = st.verlauf.length - (aufgabe && st.verlauf.at(-1)?.schluessel === aufgabe.schluessel ? 1 : 0);
  const stand = f(texte.aufgabeVon, { nr: hier + 1, anzahl: st.anzahl });
  const kopf = aufgabe ? anweisung(aufgabe, spielerTexte) : '';
  const Uebung = aufgabe ? (komponenten[aufgabe.typ as ImplementierterTyp] as ComponentType<AufgabenProps<ImplementierterTyp>>) : null;
  return (
    <section aria-labelledby={`${id}-titel`} className="spieler mx-auto flex min-h-[70svh] w-full flex-col gap-6">
      <Fortschrittsleiste
        anteil={st.verlauf.length / st.anzahl}
        beschriftung={texte.fortschritt}
        wertText={stand}
        fliesen={{ gesetzt: Array.from({ length: st.anzahl }, (_, i) => i < st.verlauf.length), hier }}
      />
      <p className="-mb-4 text-16 font-bold text-tinte-2 md:text-18">{stand}</p>
      {!aufgabe || !Uebung ? (
        <p id={`${id}-titel`} className="text-18 text-tinte-2">
          {texte.laedt}
        </p>
      ) : (
        <form
          ref={formular}
          onSubmit={absenden}
          noValidate
          data-aufgabe={aufgabe.typ}
          aria-busy={phase === 'laedt' || undefined}
          className={`flex flex-1 flex-col gap-6 ${folge > 1 ? 'aufgabe-folgt' : ''}`}
        >
          <h2
            id={`${id}-titel`}
            ref={titel}
            tabIndex={-1}
            className="text-24 leading-ueberschrift font-bold text-balance outline-none md:text-36"
          >
            <span key={kopf} className={folge > 1 ? 'kopf-folgt' : undefined}>
              {kopf}
            </span>
          </h2>
          <Grenze ersatz={<p className="text-18 text-fehler">{spielerTexte.spieler.ladefehler}</p>}>
            <Suspense fallback={<p className="text-18 text-tinte-2">{spielerTexte.spieler.laedt}</p>}>
              <Uebung
                key={aufgabe.schluessel}
                aufgabe={aufgabe as never}
                texte={spielerTexte.aufgaben}
                sprache={sprache}
                ziffern={ziffern}
                gesperrt={phase !== 'frage'}
                auswertung={auswertung}
                antwort={antwort as never}
                setzeAntwort={setAntwort}
                gibAb={gibAb}
                melde={setMeldung}
                tastatur={spielerTexte.tastatur}
                weitere={spielerTexte}
                ueberspringe={ueberspringe}
                nurUeberspringen={setNurWeiter}
                optionen={optionen}
              />
            </Suspense>
          </Grenze>
          {mitPruefen(aufgabe) && phase === 'frage' && !nurWeiter ? (
            <div className="uebung-knopf flex flex-wrap items-stretch gap-3 bg-papier *:flex-auto">
              <button type="button" onClick={weissNicht} className={WEISS_NICHT}>
                {texte.weissNicht}
              </button>
              <button type="submit" disabled={!antwort} className={PRUEFEN}>
                {spielerTexte.spieler.pruefen}
              </button>
            </div>
          ) : null}
          {phase === 'laedt' ? <p className="aufgabe-wartet">{texte.laedt}</p> : null}
        </form>
      )}
      <Rueckmeldung
        auswertung={phase === 'rueckmeldung' ? auswertung : null}
        texte={spielerTexte.spieler}
        loesungSprache={aufgabe ? loesungSprache(aufgabe) : null}
        eingabe={aufgabe && auswertung ? eingabeText(aufgabe, antwort) : null}
        wirdWiederholt={false}
        meldung={meldung}
        oben={meldung === sprung}
        onWeiter={weiter}
        weiterRef={weiterKnopf}
      />
    </section>
  );
}
