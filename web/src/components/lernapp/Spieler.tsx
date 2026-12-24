'use client';

import { ArrowRight } from 'lucide-react';
import {
  Component,
  type ComponentType,
  type FormEvent,
  type MouseEvent,
  lazy,
  type ReactNode,
  type RefObject,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { brauchtHoeren, HOER_TYPEN, istStumm } from '@/lib/lernapp/aufgaben/hilfen';
import { schauVor } from '@/lib/lernapp/aufgaben/schau';
import type { Antwort, AufgabenTyp, ImplementierterTyp, Lektion } from '@/lib/lernapp/aufgaben/schema';
import { SELBSTBEWERTUNG } from '@/lib/lernapp/bewertung';
import {
  aktuell,
  beende,
  fortschritt,
  haelt,
  mischsalz,
  pruefe,
  type Schritt,
  setzeFort,
  type Sitzung,
  type SitzungsStand,
  standVon,
  starte,
  ueberspringe,
  weiter,
  type Zusammenfassung,
  zusammenfassung,
  zusatzrunde,
} from '@/lib/lernapp/engine/sitzung';
import { lerntagVon, tageZwischen } from '@/lib/lernapp/ereignisse/serie';
import type { EreignisEntwurf } from '@/lib/lernapp/ereignisse/typen';
import { formatiere, type Werte, type Ziffern } from '@/lib/lernapp/format';
import type { KursSlug } from '@/lib/lernapp/kurse';
import { AbschlussRing } from './Abschluss';
import type { AbschlussAnzeige } from './AbschlussInhalt';
import { eingabeText } from './abweichung';
import { anweisung, loesungSprache, mitPruefen } from './uebungskopf';
import { AUFGABEN_LADER, bewerterFuer, fuerLazy, ladeTyp } from './aufgaben/lader';
import { Fortschrittsleiste } from './Fortschrittsleiste';
import type { MeldenDialogProps } from './MeldenDialog';
import { Rueckmeldung } from './Rueckmeldung';
import { useAufgabenTasten } from './tasten';
import {
  type AbgabeOption,
  type AufgabenProps,
  type MeldenTexte,
  type SpielerOptionen,
  type SpielerTexte,
  STANDARD_OPTIONEN,
  type UiSprache,
} from './typen';
import { vorab } from './vorab';
import { Zwischenhalt } from './Zwischenhalt';

/**
 * Lektionsspieler (PLAN §4, KERN §7–§9): spielt eine Lektion als reinen Zustandsautomaten (engine/sitzung.ts) und meldet
 * jedes Ereignis über `onEreignis` (Gerät, Nummer, Zeit und Lerntag ergänzt der Ausgang, lokal/ausgang.ts). Übungstypen
 * laden als eigene Chunks per `import()` (aufgaben/lader.ts), der nächste wird ab der ersten Eingabe vorab geholt; jeder
 * Chunk bringt seine Bewertung mit (`bewerterFuer`), die Route enthält keine. Texte kommen als Prop aus
 * `messages/lernapp/<ui>.json` (Namensräume `spieler` und `aufgaben`) und werden mit `format.ts` gefüllt.
 *
 * ```tsx
 * <Spieler lektion={lektion} texte={{ spieler, aufgaben }} sprache="de" onEreignis={(e) => haengeAn(sp, profil, e)} />
 * ```
 *
 * Lektionsformat: `aufgaben/schema.ts` (`LektionSchema`, passend zum Einheitenpaket nach ADR 0039). Spielbar sind die Typen
 * in `IMPLEMENTIERT` (alle Typen aus PLAN §4); andere werden übersprungen. Hörübungen fallen mit „Hörübungen aus“
 * (`optionen.hoeren`) schon beim Start weg, Sprechaufgaben mit „Sprechübungen aus“, Schrift-Aufgaben, die nur ein
 * Hörbeispiel haben, ebenso. Hörübungen, zu denen die Aufnahme noch fehlt (`istStumm`), kommen gar nicht erst; am Ende
 * steht, wie viele später dazukommen. Lädt eine Aufnahme nicht oder nach „Ich kann gerade nicht hören“ überspringt die
 * Übung selbst (`ueberspringe`, ohne Bewertung). `sprechen` und `schreiben` bewerten sich selbst und gehen ohne Rückmeldeblatt weiter;
 * `grammatik_tipp` und „Ich kann gerade nicht sprechen“ überspringen ohne Wertung. Texte zusätzlich aus den Namensräumen
 * `tastatur`, `aufgaben2`, `sprechen` und `schreiben`.
 *
 * Unterbrechen und weitermachen (`merken`, Welle 20): Nach jeder Antwort geht der Stand aufs Gerät, noch vor den Ereignissen;
 * beim nächsten Öffnen steht dieselbe Aufgabe da. Etwa nach jeder achten Aufgabe hält die Lektion an (`Zwischenhalt`).
 *
 * „Fehler melden“ (`melden`, Schalter `lernapp_meldungen`, L3-06b): Knopf im Rückmeldeblatt; der Dialog mit ALTCHA ist ein
 * eigener Chunk und lädt erst nach dem Klick (Spieler-Budget). Ohne Netz ein ehrlicher Hinweis statt Dialog.
 */
export type SpielerProps = {
  lektion: Lektion;
  texte: SpielerTexte;
  /** Oberflächensprache (Texte, Ziffern) */
  sprache: UiSprache;
  /** Ziffern der arabischen Oberfläche (O-5, Standard östlich) */
  ziffern?: Ziffern;
  onEreignis: (ereignis: EreignisEntwurf) => void;
  onFertig?: (zusammenfassung: Zusammenfassung) => void;
  /** Ziel „Zum Lernpfad“ am Ende */
  zurueckHref?: string;
  /** Nächste Lektion als goldener Knopf am Ende; `offen`, solange sie noch gesucht wird (ihr Platz bleibt frei) */
  naechste?: NaechsteLektion | 'offen' | null;
  /** Diese Lektion folgt ohne neues Laden der Seite auf die vorige: Der Fokus beginnt auf ihrer Überschrift */
  folgt?: boolean;
  /** Diese Lektion ist schon geschafft: Die Antworten liegen anders als damals (`mischsalz`), am selben Lerntag gleich */
  geuebt?: boolean;
  /** Hörübungen, Sprechübungen, Spracherkennung (Einstellungen und Schalter `lernapp_sprechen`) */
  optionen?: SpielerOptionen;
  /** „Fehler melden“ mit Kurs (Richtung) und Texten; ohne (Schalter aus, Vorschau, Einstufung) kein Knopf */
  melden?: { kurs: KursSlug; texte: MeldenTexte };
  /** Schreibabgabe an die Lehrkraft (L5-03, Schalter `lernapp_gruppen`, nur Sprachkurse); ohne kein Angebot */
  abgabe?: AbgabeOption;
  /**
   * Stand nach der Lektion (Tagesziel, Serie, neue Abzeichen; `leiteAbNachLektion`) mit seiner Anzeige, sobald Ereignisse
   * und Ableitung gespeichert sind (`nachDerLektion`). Die Anzeige ist ein eigener Chunk (Spieler-Budget, KERN 4.0 §9);
   * mit `texte.abschluss` steht sie unter Ergebnis und XP (B-30, B-33, B-34).
   */
  abschluss?: AbschlussAnzeige | null;
  /** Am Ende zeigt der Abschluss den Teppich der Einheit: Platz dafür gleich freihalten (kein Sprung) */
  teppich?: boolean;
  /** Stand der laufenden Lektion auf dem Gerät und „Später“ am Zwischenhalt; ohne (Wiederholung, Einstufung) kein Halt */
  merken?: MerkenOption;
};

/** `onStand` läuft vor `onEreignis`: Bricht dazwischen etwas ab, fehlt höchstens eine Bewertung, doppelt zählt keine. */
export type MerkenOption = { stand: SitzungsStand | null; onStand: (stand: SitzungsStand | null) => void; spaeterHref: string };

/** Ziel des Knopfs „Weiter: <Titel>“; `oeffne` wechselt ohne neues Laden der Seite */
export type NaechsteLektion = { adresse: string; titel?: string; titelSprache?: UiSprache; oeffne: () => void };

type Komponenten = { [T in ImplementierterTyp]: ComponentType<AufgabenProps<T>> };
const erzeugeKomponenten = (): Komponenten =>
  Object.fromEntries(
    (Object.keys(AUFGABEN_LADER) as ImplementierterTyp[]).map((t) => [t, lazy(() => fuerLazy(t))]),
  ) as unknown as Komponenten;

/**
 * Aufgaben, die mit den Einstellungen nicht spielbar sind, fallen vor dem Start weg (keine Sackgasse, KERN 4.0 §8), ebenso
 * Hörübungen ohne Aufnahme (`stumme`: ihre Zahl steht am Ende). Bliebe dadurch nichts übrig, bleibt die Lektion, wie sie ist.
 */
export function spielbar(lektion: Lektion, o: SpielerOptionen): { lektion: Lektion; stumme: number } {
  const moeglich = lektion.aufgaben.filter((a) => {
    if (a.typ === 'sprechen') return o.sprechen;
    return o.hoeren || !brauchtHoeren(a);
  });
  const mitTon = moeglich.filter((a) => !istStumm(a));
  const aufgaben = mitTon.length ? mitTon : moeglich;
  return {
    lektion: aufgaben.length === lektion.aufgaben.length ? lektion : { ...lektion, aufgaben },
    stumme: moeglich.length - aufgaben.length,
  };
}

/** Fängt einen fehlgeschlagenen Chunk-Abruf (z. B. ohne Netz) und bietet „Erneut versuchen“. */
class Ladegrenze extends Component<{ ersatz: ReactNode; children: ReactNode }, { fehler: boolean }> {
  state = { fehler: false };
  static getDerivedStateFromError() {
    return { fehler: true };
  }
  render() {
    return this.state.fehler ? this.props.ersatz : this.props.children;
  }
}

/** Ereignisse, die als erste Eingabe gelten (Zeiger, Taste; Klick auch für Screenreader im Lesemodus). */
const EINGABEN = ['pointerdown', 'keydown', 'click'] as const;

/** `true` ab der ersten Eingabe auf der Seite (einmal, in der Einfangphase). */
function useErsteEingabe(): boolean {
  const [da, setDa] = useState(false);
  useEffect(() => {
    if (da) return;
    const an = () => setDa(true);
    for (const art of EINGABEN) document.addEventListener(art, an, { capture: true, once: true });
    return () => {
      for (const art of EINGABEN) document.removeEventListener(art, an, { capture: true });
    };
  }, [da]);
  return da;
}

/**
 * Eigene Chunks neben den Übungstypen, geholt ab der ersten Eingabe: die Buchstabenschau vor einer Gruppe neuer Buchstaben
 * (fehlt sie ohne Netz, kommt gleich die Aufgabe) und das eigene Band am Ende.
 */
const Schau = vorab(
  () => import('./aufgaben/Buchstabenschau'),
  function OhneSchau({ onWeiter }) {
    useEffect(onWeiter, [onWeiter]);
    return null;
  },
);
const Band = vorab<{ anzahl: number }>(
  () => import('./Fertigband').then((m) => ({ default: m.Fertigband })),
  () => null,
);

/** Neben einem Chunk in derselben `Suspense`-Grenze: Der Fokus kommt erst, wenn seine Überschrift steht */
function Fokus({ ziel }: { ziel: RefObject<HTMLElement | null> }) {
  useEffect(() => ziel.current?.focus({ preventScroll: true }), [ziel]);
  return null;
}

/** Weg am Ende der Lektion: der goldene Knopf */
const WEG =
  'fertig-weg inline-flex min-h-14 druck items-center bg-gold py-2 text-18 leading-tight md:text-20 font-bold text-tinte no-underline outline-weiss hover:bg-weiss hover:text-tinte max-sm:w-full';
const KNOPF = 'min-h-14 druck rounded-pill bg-gruen-950 px-12 text-20 font-bold text-weiss hover:bg-gruen-800';

export function Spieler({
  lektion,
  texte,
  sprache,
  ziffern = 'oestlich',
  onEreignis,
  onFertig,
  zurueckHref,
  naechste: folge = null,
  folgt = false,
  geuebt = false,
  optionen = STANDARD_OPTIONEN,
  melden,
  abgabe,
  abschluss,
  teppich,
  merken,
}: SpielerProps) {
  const id = useId();
  const [{ lektion: gespielt, stumme }] = useState(() => spielbar(lektion, optionen));
  const [s, setS] = useState<Sitzung>(() => {
    const frisch = starte(gespielt, { ohne: optionen.hoeren ? [] : HOER_TYPEN });
    return (merken?.stand && setzeFort(frisch, merken.stand)) || frisch;
  });
  const [mischtag] = useState(() => (geuebt || lektion.art === 'wiederholung' ? tageZwischen('2026-01-01', lerntagVon(new Date())) : 0));
  /** Zwischenhalt: so viele Aufgaben sind durch */
  const [halt, setHalt] = useState<number | null>(null);
  /** Aufgabe, vor der die Buchstabenschau schon stand */
  const [geschaut, setGeschaut] = useState<number | null>(null);
  // Aufgabe, die sich nur überspringen lässt (Hörübung ohne Audio): kein „Prüfen“
  const [nurWeiterBei, setNurWeiterBei] = useState<number | null>(null);
  const [antwort, setAntwort] = useState<Antwort | null>(null);
  const [meldung, setMeldung] = useState('');
  /** Meldung vom Überspringen (steht über der nächsten Aufgabe) */
  const [sprung, setSprung] = useState('');
  const [komponenten, setKomponenten] = useState(erzeugeKomponenten);
  const [ladeVersuch, setLadeVersuch] = useState(0);
  const titel = useRef<HTMLHeadingElement>(null);
  const formular = useRef<HTMLFormElement>(null);
  const weiterKnopf = useRef<HTMLButtonElement>(null);
  const letzterStand = useRef<string | null>(folgt ? '' : null);
  // „Fehler melden“: Dialog erst nach dem Klick (eigener Chunk), Hinweis ohne Netz, Fokus danach zurück auf den Knopf
  const [meldeDialog, setMeldeDialog] = useState<{ Dialog: ComponentType<MeldenDialogProps>; aufgabe: string } | null>(null);
  const [meldeHinweis, setMeldeHinweis] = useState('');
  const meldeKnopf = useRef<HTMLButtonElement>(null);
  const a = aktuell(s);
  /** Buchstaben, die vor dieser Aufgabe zum ersten Mal zu sehen sind (nie bei der Wiederholung am Ende) */
  const schau = a && !a.wiederholung && s.phase === 'frage' && halt === null && geschaut !== a.index ? schauVor(s.aufgaben, a.index) : [];
  const zeigtSchau = schau.length > 0;
  /** Was die Übung zeigt: dieselbe Aufgabe, neu gemischt (`mischsalz`). Bewertet, gemeldet und gemerkt wird die echte */
  const echte = a?.aufgabe;
  const salz = mischsalz(s, mischtag);
  const gezeigt = echte && salz ? { ...echte, schluessel: echte.schluessel + salz } : echte;
  useAufgabenTasten(formular, s.phase === 'frage' && !meldeDialog);
  const naechsteLektion = folge === 'offen' ? null : folge;
  const f = (vorlage: string, werte?: Werte) => formatiere(vorlage, werte, sprache, ziffern);

  // Fokus: nach dem Prüfen auf „Weiter“, bei neuer Aufgabe und am Ende auf die Überschrift (nicht beim ersten Anzeigen)
  useEffect(() => {
    // Der Stand statt eines Schalters: So gilt „nicht beim ersten Anzeigen“ auch im doppelten Effektlauf der Entwicklung
    const stand = [s.phase, s.pos, halt, zeigtSchau].join();
    const vorher = letzterStand.current;
    letzterStand.current = stand;
    if (vorher === null || vorher === stand) return;
    // Das Blatt haftet am unteren Rand und ist schon im Bild: ohne Rollen, sonst springt die Aufgabe weg
    if (s.phase === 'rueckmeldung') weiterKnopf.current?.focus({ preventScroll: true });
    else {
      // Alles andere beginnt oben, das gewebte Band bleibt an seinem Platz
      window.scrollTo({ top: 0, behavior: 'instant' });
      titel.current?.focus({ preventScroll: true });
    }
  }, [s.phase, s.pos, halt, zeigtSchau]);

  // nächsten Übungstyp vorab laden (eigener Chunk mit Bewertung, KERN §9) – ab der ersten Eingabe, damit beim Öffnen nur
  // die erste Aufgabe lädt (Spieler-Route: zusätzlich zur Hülle ≤ 60 KB, TBT)
  const eingabe = useErsteEingabe();
  useEffect(() => {
    const naechste = s.aufgaben[s.reihe[s.pos + 1] ?? -1];
    if (eingabe && naechste && naechste.typ in AUFGABEN_LADER) void ladeTyp(naechste.typ as ImplementierterTyp).catch(() => undefined);
  }, [eingabe, s.aufgaben, s.reihe, s.pos]);
  useEffect(() => {
    if (!eingabe) return;
    if (schauVor(s.aufgaben, s.reihe[s.pos + 1] ?? -1).length) Schau.hole();
    if (s.pos + 2 >= s.reihe.length) Band.hole();
  }, [eingabe, s.aufgaben, s.reihe, s.pos]);

  /** Neuer Zustand: zuerst der Stand aufs Gerät, dann die Ereignisse (`merken`) */
  function uebernimm({ sitzung, ereignisse }: Schritt) {
    merken?.onStand(standVon(sitzung));
    setS(sitzung);
    setHalt(merken ? haelt(sitzung) : null);
    ereignisse.forEach((e) => onEreignis(e));
    if (sitzung.phase === 'fertig') onFertig?.(zusammenfassung(sitzung));
  }

  function gibAb(x: Antwort) {
    // die Bewertung kommt mit dem Chunk des Typs; ohne geladene Komponente gibt es keine Antwort
    const bewerte = a && bewerterFuer(a.aufgabe.typ);
    if (s.phase !== 'frage' || !bewerte) return;
    const r = pruefe(s, x, bewerte);
    // Selbstbewertung (Sprechen, Schreiben): die Lernenden haben schon geurteilt – ohne Rückmeldeblatt weiter
    if (SELBSTBEWERTUNG.has(x.typ)) return schliesse(r.sitzung, r.ereignisse);
    uebernimm(r);
    setMeldung('');
  }

  /** Nach einer Zwischenstufe direkt zur nächsten Aufgabe (bzw. zum Ende). */
  function schliesse(zwischen: Sitzung, vorher: EreignisEntwurf[]) {
    const r = weiter(zwischen);
    uebernimm({ sitzung: r.sitzung, ereignisse: [...vorher, ...r.ereignisse] });
    setAntwort(null);
    setMeldung('');
  }

  function absenden(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (antwort) gibAb(antwort);
  }

  async function oeffneMelden() {
    if (!melden || !a) return;
    const aufgabe = a.aufgabe.schluessel;
    setMeldeHinweis('');
    if (navigator.onLine === false) return setMeldeHinweis(melden.texte.ohneNetz);
    try {
      const { default: Dialog } = await import('./MeldenDialog');
      setMeldeDialog({ Dialog, aufgabe });
    } catch {
      setMeldeHinweis(melden.texte.ohneNetz);
    }
  }

  function schliesseMelden() {
    setMeldeDialog(null);
    requestAnimationFrame(() => meldeKnopf.current?.focus());
  }

  function naechste() {
    uebernimm(weiter(s));
    setAntwort(null);
    setMeldung('');
    setMeldeHinweis('');
  }

  /** „Weiter: <Titel>“ ohne neues Laden; mit Taste oder Mausrad geöffnet (neuer Tab) bleibt es ein gewöhnlicher Verweis */
  function oeffneNaechste(e: MouseEvent<HTMLAnchorElement>) {
    if (!naechsteLektion || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    e.currentTarget.setAttribute('aria-busy', 'true');
    naechsteLektion.oeffne();
  }

  const pos = s.pos;
  const nurUeberspringen = useCallback((ja: boolean) => setNurWeiterBei((alt) => (ja ? pos : alt === pos ? null : alt)), [pos]);

  /** Ohne Wertung weiter (gelesener Tipp, Hörübung ohne Audio, „Ich kann gerade nicht hören/sprechen“). */
  function ueberspringeAufgabe({ typen, hoeren, meldung }: { typen?: readonly AufgabenTyp[]; hoeren?: boolean; meldung?: string } = {}) {
    if (s.phase !== 'frage') return;
    uebernimm(ueberspringe(s, { typen, hoeren }));
    setAntwort(null);
    setMeldung(meldung ?? '');
    setSprung(meldung ?? '');
  }

  function erneutLaden() {
    setKomponenten(erzeugeKomponenten());
    setLadeVersuch((n) => n + 1);
  }

  // Halt unterwegs; oder wieder geöffnet, als nach der letzten Rückmeldung nur noch „Weiter“ fehlte
  const amSchluss = s.phase === 'frage' && !a;
  if (merken && (halt !== null || amSchluss)) {
    const nr = halt ?? s.aufgaben.length;
    return (
      <Zwischenhalt
        id={`${id}-halt`}
        titelRef={titel}
        gewebt={s.abgeschlossen.slice(0, nr)}
        anzahl={s.aufgaben.length}
        stand={f(texte.spieler.halt, { nr, anzahl: s.aufgaben.length })}
        texte={texte.spieler}
        spaeterHref={amSchluss ? undefined : merken.spaeterHref}
        onWeiter={() => (amSchluss ? uebernimm(beende(s)) : setHalt(null))}
      />
    );
  }

  if (s.phase === 'fertig' || !a) {
    const z = zusammenfassung(s);
    const [vorTitel = '', nachTitel = ''] = texte.spieler.weiterMit.split('{titel}');
    return (
      <section aria-labelledby={`${id}-fertig`} className={`fertig ${teppich ? 'fertig-teppich' : ''}`}>
        <Suspense fallback={null}>
          <Band.Baustein anzahl={s.aufgaben.length} />
        </Suspense>
        <div className="fertig-kopf">
          {/* Nach einer Lektion eines Kurses ist die neue Fliese das Zeichen (`Knuepfmoment`), sonst der Stern */}
          {z.gesamt && !teppich ? <AbschlussRing /> : null}
          <h2 id={`${id}-fertig`} ref={titel} tabIndex={-1} className="text-display-1 leading-none font-bold text-balance outline-none">
            {z.gesamt || s.aufgaben.length ? texte.spieler.fertigTitel : texte.spieler.leer}
          </h2>
          {z.gesamt ? (
            <div className="fertig-ergebnis">
              <p className="zeit text-display-2 text-gold">{f(texte.spieler.xp, { n: z.xp })}</p>
              <p className="text-18 text-pretty md:text-20">{f(texte.spieler.fertigText, { richtig: z.richtig, gesamt: z.gesamt })}</p>
            </div>
          ) : null}
        </div>
        <div className={`fertig-wege ${folge ? 'fertig-wege-zwei' : ''}`}>
          {naechsteLektion ? (
            <a href={naechsteLektion.adresse} onClick={oeffneNaechste} className={`${WEG} justify-between gap-4 ps-8 pe-5 text-start`}>
              {naechsteLektion.titel ? (
                <span>
                  {vorTitel}
                  <span lang={naechsteLektion.titelSprache} dir="auto">
                    {naechsteLektion.titel}
                  </span>
                  {nachTitel}
                </span>
              ) : (
                <span>{texte.spieler.weiterNaechste}</span>
              )}
              <ArrowRight aria-hidden className="fertig-weg-pfeil size-6 shrink-0 rtl:rotate-180" strokeWidth={2.5} />
            </a>
          ) : null}
          {zurueckHref ? (
            <a
              href={zurueckHref}
              className={
                naechsteLektion
                  ? 'inline-flex min-h-12 items-center text-18 text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-gold'
                  : `${WEG} justify-center px-12`
              }
            >
              {texte.spieler.zurueck}
            </a>
          ) : null}
        </div>
        {z.gesamt && abschluss && texte.abschluss ? (
          <abschluss.Anzeige stand={abschluss.stand} kurs={abschluss.kurs} texte={texte.abschluss} ui={sprache} ziffern={ziffern} />
        ) : null}
        {stumme ? <p className="fertig-spaeter">{f(texte.spieler.hoerenSpaeter, { n: stumme })}</p> : null}
      </section>
    );
  }

  const aufgabe = a.aufgabe;
  const kopf = anweisung(gezeigt ?? aufgabe, texte);
  const runde = zusatzrunde(s);
  // „Weiter“ (`aufgabe-folgt` in aufgabe.css): Band und Tafel stehen, nur der neue Inhalt kommt; die erste Aufgabe bleibt ruhig
  const vorige = s.pos > 0 ? s.aufgaben[s.reihe[s.pos - 1] ?? -1] : undefined;
  const Uebung = komponenten[aufgabe.typ as ImplementierterTyp] as ComponentType<AufgabenProps<ImplementierterTyp>>;
  const stand = f(texte.spieler.aufgabeVon, { nr: a.index + 1, anzahl: s.aufgaben.length });
  const leiste = (
    <Fortschrittsleiste
      anteil={fortschritt(s)}
      beschriftung={texte.spieler.fortschritt}
      wertText={stand}
      fliesen={{ gesetzt: s.aufgaben.map((_, i) => Boolean(s.abgeschlossen[i])), hier: a.index }}
    />
  );
  if (zeigtSchau)
    return (
      <section aria-labelledby={`${id}-schau`} className="spieler mx-auto flex min-h-[70svh] w-full flex-col gap-6">
        {leiste}
        <Suspense fallback={null}>
          <Schau.Baustein
            id={`${id}-schau`}
            titelRef={titel}
            ziele={schau}
            texte={texte}
            sprache={sprache}
            ziffern={ziffern}
            onWeiter={() => setGeschaut(a.index)}
          />
          <Fokus ziel={titel} />
        </Suspense>
      </section>
    );

  const auswertung = s.phase === 'rueckmeldung' ? s.letzte : null;
  // nur überspringen: Hörübung ohne Clip („Audio folgt“) oder Wiedergabe auf dem Gerät nicht möglich (meldet die Übung)
  const ohneAudio = istStumm(aufgabe);
  const nurWeiter = ohneAudio || nurWeiterBei === s.pos;

  return (
    <section
      aria-labelledby={`${id}-titel`}
      className={`spieler mx-auto flex min-h-[70svh] w-full flex-col gap-6 ${folgt ? 'lektion-folgt' : ''}`}
    >
      {leiste}
      <p className="-mb-4 text-16 font-bold text-tinte-2 md:text-18">{runde ? f(texte.spieler.nochEinmal, runde) : stand}</p>
      <form
        ref={formular}
        onSubmit={absenden}
        noValidate
        data-aufgabe={aufgabe.typ}
        data-vorige={vorige?.typ}
        className={`flex flex-1 flex-col gap-6 ${vorige ? 'aufgabe-folgt' : ''}`}
      >
        <h2
          id={`${id}-titel`}
          ref={titel}
          tabIndex={-1}
          className="text-24 leading-ueberschrift font-bold text-balance outline-none md:text-36"
        >
          <span key={kopf} className={vorige && anweisung(vorige, texte) !== kopf ? 'kopf-folgt' : undefined}>
            {kopf}
          </span>
        </h2>
        <Ladegrenze
          key={ladeVersuch}
          ersatz={
            <div className="flex flex-col items-start gap-3">
              <p className="text-18 text-fehler">{texte.spieler.ladefehler}</p>
              <button type="button" onClick={erneutLaden} className={KNOPF}>
                {texte.spieler.erneut}
              </button>
            </div>
          }
        >
          <Suspense fallback={<p className="lerntafel tafel-laedt text-18">{texte.spieler.laedt}</p>}>
            <Uebung
              key={s.pos}
              aufgabe={(gezeigt ?? aufgabe) as never}
              texte={texte.aufgaben}
              sprache={sprache}
              ziffern={ziffern}
              gesperrt={s.phase !== 'frage'}
              auswertung={auswertung}
              antwort={antwort as never}
              setzeAntwort={setAntwort}
              gibAb={gibAb}
              melde={setMeldung}
              tastatur={texte.tastatur}
              weitere={texte}
              ueberspringe={ueberspringeAufgabe}
              nurUeberspringen={nurUeberspringen}
              optionen={optionen}
              abgabe={abgabe}
            />
          </Suspense>
        </Ladegrenze>
        {mitPruefen(aufgabe) && s.phase === 'frage' && !nurWeiter ? (
          <button type="submit" disabled={!antwort} className={`${KNOPF} uebung-knopf disabled:bg-linie disabled:text-tinte-2`}>
            {texte.spieler.pruefen}
          </button>
        ) : null}
      </form>
      <Rueckmeldung
        auswertung={auswertung}
        texte={texte.spieler}
        loesungSprache={loesungSprache(aufgabe)}
        eingabe={auswertung ? eingabeText(aufgabe, antwort) : null}
        loesungOben={aufgabe.typ === 'wahr_falsch'}
        wirdWiederholt={auswertung !== null && !s.abgeschlossen[a.index]}
        meldung={meldung}
        oben={meldung === sprung}
        onWeiter={naechste}
        weiterRef={weiterKnopf}
        melden={melden ? { knopf: melden.texte.knopf, onMelden: () => void oeffneMelden(), hinweis: meldeHinweis } : undefined}
        meldenRef={meldeKnopf}
      />
      {meldeDialog && melden ? (
        <meldeDialog.Dialog kurs={melden.kurs} aufgabe={meldeDialog.aufgabe} texte={melden.texte} onSchliessen={schliesseMelden} />
      ) : null}
    </section>
  );
}
