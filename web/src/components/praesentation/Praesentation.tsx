'use client';

import {
  ArrowRight,
  AudioLines,
  Captions,
  CaptionsOff,
  Languages,
  LoaderCircle,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import { type ReactNode, type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react';
import type { AblaufSchritt, Ansicht, PraesentationsSprache } from '@/lib/praesentation/drehbuch';
import { sichtbarerKasten } from './geometrie';
import { Regie } from './regie';

type Sprache = PraesentationsSprache;
const SPRACHEN: readonly Sprache[] = ['de', 'tr'];

export type StartTexte = {
  kicker: string;
  titel: string;
  einleitung: string;
  waehlen: string;
  starten: string;
  vorbereitungTitel: string;
  vorbereitung: string[];
  kiHinweis: string;
  /** Hinweis auf die Testversion mit Beispieldaten – nur in der Vorführung (ADR 0052), sonst leer. */
  testHinweis: string;
  ohneTon: string;
  /** Direktstart, den der Browser ohne Klick nicht mit Ton abspielen darf: Bitte um einen Klick auf die Sprache. */
  klick: string;
  /** Name der Sprache in ihr selbst („Deutsch“, „Türkçe“) und die Dauer in der Sprache der Seite. */
  sprachen: Record<Sprache, { name: string; dauer: string; ohneTon: boolean }>;
};

export type SpielerTexte = {
  rahmenTitel: string;
  /** „Kapitel 3 von 13 · Kalender“ je Kapitel, fertig vom Server. */
  kapitel: string[];
  anhalten: string;
  fortsetzen: string;
  weiter: string;
  zurueck: string;
  beenden: string;
  untertitel: string;
  vollbild: string;
  laedt: string;
  kiMarke: string;
  angehalten: string;
  steuerung: string;
  ende: { titel: string; text: string; nochmal: string; andereSprache: string; zurWebsite: string; websiteZiel: string };
};

type Phase = 'start' | 'laeuft' | 'ende';

/** Klassen zusammensetzen – ohne tailwind-merge (`cn`), das öffentliche Seiten nicht laden (K-12, bundle-regeln). */
const cn = (...teile: (string | false | undefined)[]) => teile.filter(Boolean).join(' ');
type Zeiger = { x: number; y: number; sichtbar: boolean; klick: number };

/** Ruhezeit, nach der Steuerung und Mauszeiger verschwinden. */
const RUHE_MS = 2600;
/** Die Ladeanzeige erscheint erst nach dieser Wartezeit: Schnelle Seitenwechsel blitzen im Videocall nicht auf. */
const LADEANZEIGE_NACH_MS = 400;
/**
 * Telefonansicht: logische Bildschirmgröße eines gängigen Telefons, dazu Eckenradius und Gehäuserand des gezeichneten
 * Geräts. Maße eines Geräts, keine Design-Tokens (die Radien in globals.css gelten für Karten und Knöpfe).
 */
const TELEFON_BREITE = 390;
const TELEFON_HOEHE = 844;
const TELEFON_RADIUS = 36;
const TELEFON_GEHAEUSE = 10;
/**
 * Hervorhebung: 3-px-Ring in gruen-700, 7-px-Schein in gruen-100 und gedämpfte Umgebung (tinte, 34 %) über einen
 * Schatten bis an den Rand. Farben aus den Tokens; für Ringbreiten und Dämpfung gibt es keine.
 */
const MARKE_SCHATTEN =
  '0 0 0 3px var(--color-gruen-700), 0 0 0 7px color-mix(in srgb, var(--color-gruen-100) 70%, transparent), 0 0 0 200vmax color-mix(in srgb, var(--color-tinte) 34%, transparent)';

/** Wunsch nach reduzierter Bewegung (wie in der Regie) – `motion-reduce:`-Klassen wirken nicht auf die Web Animations API. */
const bewegungReduziert = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Zeit-Token in Millisekunden: „640ms“ wie in globals.css oder „.64s“, wie es nach dem Minifizieren im Browser steht. */
function millisekunden(wert: string): number {
  const zahl = Number.parseFloat(wert);
  return wert.trim().endsWith('ms') ? zahl : zahl * 1000;
}

/**
 * Selbstpräsentation (ADR 0053): Die Website zeigt sich im Rahmen selbst und spricht dazu. Startbildschirm mit
 * Sprachwahl (Deutsch, Türkisch), dann führt die Regie durch die echten Seiten; Untertitel und Steuerung unten, am Ende
 * ein Abschlussbild. Alle Texte kommen fertig vom Server (kein next-intl im Browser).
 */
export function Praesentation({
  ablaeufe,
  start,
  spieler,
}: {
  ablaeufe: Record<Sprache, AblaufSchritt[]>;
  start: StartTexte;
  spieler: Record<Sprache, SpielerTexte>;
}) {
  const [phase, setPhase] = useState<Phase>('start');
  const [sprache, setSprache] = useState<Sprache>('de');
  const [index, setIndex] = useState(0);
  const [ansicht, setAnsicht] = useState<Ansicht>('voll');
  const [laedt, setLaedt] = useState(false);
  const [pausiert, setPausiert] = useState(false);
  const [untertitel, setUntertitel] = useState(true);
  const [wach, setWach] = useState(true);
  const [vollbild, setVollbild] = useState(false);
  const [leisteHoehe, setLeisteHoehe] = useState(0);
  const [zeiger, setZeiger] = useState<Zeiger>({ x: 0, y: 0, sichtbar: false, klick: 0 });
  /** Mauszeiger über der Steuerung: Sie bleibt dann stehen. */
  const [zeigerInSteuerung, setZeigerInSteuerung] = useState(false);
  /** Die Regie meldet: Der aktuelle Satz läuft ohne Ton (Ladefehler oder vom Browser verweigert), nur mit Untertitel. */
  const [tonFehler, setTonFehler] = useState(false);
  /** Direktstart (`?start=de|tr`), den der Browser ohne Klick nicht mit Ton abspielen darf: diese Sprache vorgewählt. */
  const [vorwahl, setVorwahl] = useState<Sprache | null>(null);

  const rahmenRef = useRef<HTMLIFrameElement>(null);
  const tonRef = useRef<HTMLAudioElement>(null);
  const buehneRef = useRef<HTMLDivElement>(null);
  const leisteRef = useRef<HTMLDivElement>(null);
  const markeRef = useRef<HTMLDivElement>(null);
  const wellenRef = useRef<HTMLSpanElement>(null);
  const regieRef = useRef<Regie | null>(null);
  const markiertRef = useRef<Element | null>(null);
  const verdecktRef = useRef(0);
  const ruheRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ladeUhrRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nochmalRef = useRef<HTMLButtonElement>(null);
  const startKnopfRef = useRef<HTMLButtonElement>(null);
  const gelaufenRef = useRef(false);

  const schritte = ablaeufe[sprache];
  const schritt = schritte[index];
  const texte = spieler[sprache];

  // Höhe der Untertitel-Leiste: Telefonansicht und Scrollziele rechnen mit ihr
  useEffect(() => {
    const leiste = leisteRef.current;
    if (!leiste) return;
    const beobachter = new ResizeObserver(() => setLeisteHoehe(leiste.offsetHeight));
    beobachter.observe(leiste);
    return () => beobachter.disconnect();
  }, []);

  useEffect(() => {
    verdecktRef.current = ansicht === 'voll' ? leisteHoehe : 0;
  }, [ansicht, leisteHoehe]);

  // Hervorhebung folgt dem Element in jedem Bild (Scrollen, Nachladen, Größenwechsel) – ohne React-Neuzeichnen
  useEffect(() => {
    if (phase !== 'laeuft') return;
    let bild = 0;
    const folge = () => {
      const marke = markeRef.current;
      const rahmen = rahmenRef.current;
      const element = markiertRef.current;
      if (marke && rahmen) {
        let kasten = null;
        if (element?.isConnected) {
          const r = element.getBoundingClientRect();
          kasten = sichtbarerKasten(
            { links: r.left, oben: r.top, breite: r.width, hoehe: r.height },
            { links: 0, oben: 0, breite: rahmen.clientWidth, hoehe: rahmen.clientHeight - verdecktRef.current },
          );
        }
        if (kasten) {
          marke.style.opacity = '1';
          marke.style.transform = `translate(${kasten.links}px, ${kasten.oben}px)`;
          marke.style.width = `${kasten.breite}px`;
          marke.style.height = `${kasten.hoehe}px`;
        } else {
          marke.style.opacity = '0';
        }
      }
      bild = requestAnimationFrame(folge);
    };
    bild = requestAnimationFrame(folge);
    return () => cancelAnimationFrame(bild);
  }, [phase]);

  // Klick-Welle des Zeigers: Dauer und Kurve aus den Tokens (--dauer-auftritt, --ease-eintritt), denn die Web Animations
  // API kennt keine CSS-Variablen. Bei reduzierter Bewegung keine Welle.
  useEffect(() => {
    const welle = wellenRef.current;
    if (!zeiger.klick || !welle?.animate || bewegungReduziert()) return;
    const stil = getComputedStyle(document.documentElement);
    const dauer = millisekunden(stil.getPropertyValue('--dauer-auftritt'));
    const kurve = stil.getPropertyValue('--ease-eintritt').trim();
    if (!Number.isFinite(dauer) || !kurve) return;
    welle.animate(
      [
        { transform: 'scale(0.3)', opacity: 0.9 },
        { transform: 'scale(2.4)', opacity: 0 },
      ],
      { duration: dauer, easing: kurve },
    );
  }, [zeiger.klick]);

  useEffect(() => {
    const wechsel = () => setVollbild(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', wechsel);
    return () => document.removeEventListener('fullscreenchange', wechsel);
  }, []);

  useEffect(
    () => () => {
      regieRef.current?.stopp();
      clearTimeout(ladeUhrRef.current);
    },
    [],
  );

  // Fokus beim Wechsel der Phase: Das Abschlussbild bekommt ihn (sonst fiele er mit der Steuerung auf die Seite), nach
  // „Sprache wählen“ der erste Sprachknopf. Beim ersten Aufruf der Seite bleibt der Fokus, wo er ist.
  useEffect(() => {
    if (phase === 'ende') nochmalRef.current?.focus();
    else if (phase === 'start' && gelaufenRef.current) startKnopfRef.current?.focus();
  }, [phase]);

  // Direktstart vom Assistenten der Startseite (`?start=de|tr`, ADR 0053): Darf der Browser hier Ton ohne Klick
  // abspielen (in Chrome nach dem Klick auf der Startseite), läuft die Vorstellung sofort; sonst steht das Startbild mit
  // der gewählten Sprache im Fokus – nie startet sie stumm. Die Probe spielt den ersten Satz bei Lautstärke 0 an.
  const direkt = useEffectEvent((spr: Sprache, erlaubt: boolean) => {
    // Neu laden zeigt danach die Auswahl, statt noch einmal zu starten
    window.history.replaceState(window.history.state, '', window.location.pathname);
    if (erlaubt) starten(spr);
    else setVorwahl(spr);
  });
  useEffect(() => {
    const wunsch = new URLSearchParams(window.location.search).get('start');
    if (wunsch !== 'de' && wunsch !== 'tr') return;
    let aus = false;
    const ton = tonRef.current;
    const erster = ablaeufe[wunsch].find((s) => s.ton)?.ton?.datei;
    if (!ton || !erster) {
      direkt(wunsch, true);
      return;
    }
    ton.src = erster;
    ton.volume = 0;
    ton.play().then(
      () => {
        if (aus) return;
        ton.pause();
        ton.volume = 1;
        direkt(wunsch, true);
      },
      () => {
        if (aus) return;
        ton.volume = 1;
        direkt(wunsch, false);
      },
    );
    return () => {
      aus = true;
      ton.pause();
      ton.volume = 1;
    };
  }, [ablaeufe]);

  useEffect(() => {
    if (vorwahl) startKnopfRef.current?.focus();
  }, [vorwahl]);

  function regieFuer(spr: Sprache): Regie {
    regieRef.current?.stopp();
    const regie = new Regie(rahmenRef.current!, tonRef.current!, ablaeufe[spr], {
      schritt: (i) => {
        setTonFehler(false);
        setIndex(i);
      },
      // Ladeanzeige verzögert: erst sichtbar, wenn das Laden länger als LADEANZEIGE_NACH_MS dauert
      laedt: (an) => {
        clearTimeout(ladeUhrRef.current);
        if (an) ladeUhrRef.current = setTimeout(() => setLaedt(true), LADEANZEIGE_NACH_MS);
        else setLaedt(false);
      },
      ansicht: setAnsicht,
      stumm: setTonFehler,
      markiere: (element) => {
        markiertRef.current = element;
      },
      zeiger: (element, klick) => {
        const buehne = buehneRef.current;
        const rahmen = rahmenRef.current;
        if (!element || !buehne || !rahmen) return setZeiger((z) => ({ ...z, sichtbar: false }));
        const r = element.getBoundingClientRect();
        const b = buehne.getBoundingClientRect();
        const f = rahmen.getBoundingClientRect();
        setZeiger((z) => ({
          x: f.left - b.left + r.left + Math.min(r.width / 2, 48),
          y: f.top - b.top + r.top + r.height / 2,
          sichtbar: true,
          klick: klick ? z.klick + 1 : z.klick,
        }));
      },
      ende: () => {
        markiertRef.current = null;
        setPhase('ende');
      },
      verdeckt: () => verdecktRef.current,
    });
    regieRef.current = regie;
    return regie;
  }

  /** Startet in einer Sprache. Der Ton wird im Klick freigeschaltet (Safari spielt sonst später nichts ab). */
  function starten(spr: Sprache) {
    const ton = tonRef.current;
    const erster = ablaeufe[spr].find((s) => s.ton)?.ton?.datei;
    if (ton && erster) {
      ton.muted = true;
      ton.src = erster;
      ton
        .play()
        .then(() => {
          if (ton.muted) ton.pause();
        })
        .catch(() => undefined)
        .finally(() => {
          ton.muted = false;
        });
    }
    setSprache(spr);
    setIndex(0);
    setAnsicht('voll');
    setPausiert(false);
    setPhase('laeuft');
    setZeiger((z) => ({ ...z, sichtbar: false }));
    setZeigerInSteuerung(false);
    markiertRef.current = null;
    gelaufenRef.current = true;
    wecken();
    regieFuer(spr).starte(0);
  }

  function springe(ziel: number) {
    setPausiert(false);
    regieRef.current?.starte(ziel);
  }

  function pauseUmschalten() {
    const regie = regieRef.current;
    if (!regie) return;
    if (pausiert) regie.fortsetzen();
    else regie.pause();
    setPausiert(!pausiert);
  }

  function beenden() {
    regieRef.current?.stopp();
    markiertRef.current = null;
    setPausiert(false);
    setPhase('ende');
  }

  function zurAuswahl() {
    regieRef.current?.stopp();
    setAnsicht('voll');
    setPhase('start');
  }

  function vollbildUmschalten() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  }

  function wecken() {
    setWach(true);
    clearTimeout(ruheRef.current);
    ruheRef.current = setTimeout(() => setWach(false), RUHE_MS);
  }

  // Tastatur: Leertaste (K) anhalten, Pfeile zurück/weiter, F Vollbild, U Untertitel. Auch aus dem Rahmen (wer angehalten
  // in die Seite geklickt hat, setzt mit der Leertaste fort) – dort ohne Pfeile, die scrollen die Seite.
  useEffect(() => {
    if (phase !== 'laeuft') return;
    const taste = (e: KeyboardEvent, ausRahmen: boolean) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const ziel = e.target as HTMLElement | null;
      if (ziel?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      const k = e.key.toLowerCase();
      // Leertaste hält immer an – auch auf einem Knopf der Steuerung (wie bei Videospielern; Knöpfe gehen mit Enter)
      if (k === ' ' || k === 'k') {
        e.preventDefault();
        pauseUmschalten();
      } else if (k === 'arrowright' && !ausRahmen) springe(index + 1);
      else if (k === 'arrowleft' && !ausRahmen) springe(index - 1);
      else if (k === 'f') vollbildUmschalten();
      else if (k === 'u') setUntertitel((u) => !u);
      else return;
      wecken();
    };
    const hier = (e: KeyboardEvent) => taste(e, false);
    const imRahmen = (e: KeyboardEvent) => taste(e, true);
    const rahmen = rahmenRef.current;
    let fenster: Window | null = null;
    const anbinden = () => {
      try {
        fenster?.removeEventListener('keydown', imRahmen);
        fenster = rahmen?.contentWindow ?? null;
        fenster?.addEventListener('keydown', imRahmen);
      } catch {
        fenster = null;
      }
    };
    anbinden();
    rahmen?.addEventListener('load', anbinden);
    window.addEventListener('keydown', hier);
    return () => {
      window.removeEventListener('keydown', hier);
      rahmen?.removeEventListener('load', anbinden);
      try {
        fenster?.removeEventListener('keydown', imRahmen);
      } catch {
        // Rahmen schon fort
      }
    };
  });

  const telefon = ansicht === 'telefon';
  const steuerungSichtbar = phase === 'laeuft' && (wach || pausiert || zeigerInSteuerung);
  /** Satz ohne Ton (keine Datei oder Ladefehler): Dann liest ein Screenreader den Untertitel vor, sonst die KI-Stimme. */
  const stumm = !schritt?.ton || tonFehler;
  const fortschritt = phase === 'ende' ? 100 : Math.round((index / Math.max(1, schritte.length)) * 100);

  return (
    <div
      className={cn('fixed inset-0 overflow-hidden bg-gruen-950 text-weiss', phase === 'laeuft' && !steuerungSichtbar && 'cursor-none')}
      onPointerMove={phase === 'laeuft' ? wecken : undefined}
    >
      {/* Bühne: der Rahmen mit der echten Website, als Ganzes oder im Telefon. Hinter Start- und Abschlussbild inert:
          Die Seite im Rahmen ist dann weder per Tab noch für Screenreader erreichbar. */}
      <div
        ref={buehneRef}
        inert={phase !== 'laeuft'}
        className="absolute left-1/2 -translate-x-1/2 overflow-hidden bg-papier transition-[width,height,top,border-radius,outline-width] duration-(--dauer-auftritt) ease-standard motion-reduce:transition-none"
        style={
          telefon
            ? {
                // 24 px Abstand oben und unten (über der Leiste), im 4-px-Raster
                top: 'calc(var(--spacing) * 6)',
                width: TELEFON_BREITE,
                height: `min(${TELEFON_HOEHE}px, calc(100% - ${leisteHoehe}px - var(--spacing) * 12))`,
                borderRadius: TELEFON_RADIUS,
                outline: `${TELEFON_GEHAEUSE}px solid var(--color-tinte)`,
              }
            : { top: 0, width: '100%', height: '100%', borderRadius: 0, outline: '0 solid var(--color-tinte)' }
        }
      >
        <iframe ref={rahmenRef} title={texte.rahmenTitel} tabIndex={pausiert ? 0 : -1} className="block size-full border-0 bg-papier" />
        {/* Sperrt Maus und Rad, solange die Vorstellung läuft; angehalten darf man selbst klicken */}
        <div aria-hidden className={cn('absolute inset-0', (pausiert || phase !== 'laeuft') && 'pointer-events-none')} onClick={wecken} />
        <div
          ref={markeRef}
          aria-hidden
          data-praesentation="marke"
          className="pointer-events-none absolute top-0 left-0 rounded-lg opacity-0 transition-opacity duration-(--dauer-wechsel) motion-reduce:transition-none"
          style={{ boxShadow: MARKE_SCHATTEN }}
        />
        {/* Zeigerweg in --dauer-auftritt (640 ms): Er steht, bevor die Regie klickt (950 ms nach dem Start des Wegs) */}
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute top-0 left-0 transition-[transform,opacity] duration-(--dauer-auftritt) ease-standard motion-reduce:transition-none',
            zeiger.sichtbar ? 'opacity-100' : 'opacity-0',
          )}
          style={{ transform: `translate(${zeiger.x}px, ${zeiger.y}px)` }}
        >
          <span ref={wellenRef} className="absolute -top-5 -left-5 size-10 rounded-pill bg-gruen-700/40 opacity-0" />
          {/* Weiße Fläche mit dunkler Kontur: auf hellen wie dunklen Seiten sichtbar, ohne Schatten */}
          <svg width="28" height="28" viewBox="0 0 24 24" className="relative">
            <path
              d="M4 2.5 L4 19 L8.6 14.9 L11.6 21.5 L14.6 20.2 L11.7 13.7 L17.8 13.4 Z"
              fill="var(--color-weiss)"
              stroke="var(--color-tinte)"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Ladeanzeige: erst nach einer kurzen Weile sichtbar (LADEANZEIGE_NACH_MS), damit schnelle Wechsel nicht
          flackern. Die Statusregion steht dauerhaft, nur ihr Inhalt wechselt – so wird er zuverlässig angesagt. */}
      <div role="status" className="absolute top-4 left-1/2 z-10 -translate-x-1/2">
        {phase === 'laeuft' && laedt && (
          <span className="flex items-center gap-2 rounded-pill bg-gruen-950/90 px-4 py-2 text-16 text-weiss shadow-s2">
            <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
            <span lang={sprache}>{texte.laedt}</span>
          </span>
        )}
      </div>

      {/* Untertitel-Leiste mit Fortschritt und Kennzeichnung der künstlichen Stimme */}
      <div
        ref={leisteRef}
        lang={sprache}
        data-praesentation="leiste"
        className={cn('absolute inset-x-0 bottom-0 z-10 bg-gruen-950/95', phase === 'start' && 'invisible')}
      >
        <div className="h-1 bg-gruen-800">
          <div
            className="h-full bg-gruen-100 transition-[width] duration-(--dauer-wechsel) motion-reduce:transition-none"
            style={{ width: `${fortschritt}%` }}
          />
        </div>
        <div className="mx-auto flex min-h-20 max-w-(--container-inhalt) items-center gap-4 px-4 py-3 md:px-8">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-pill border border-gruen-100/40 px-3 py-1 text-16 text-gruen-100">
            <AudioLines aria-hidden className="size-4" />
            {texte.kiMarke}
          </span>
          {/* Untertitel als höfliche Live-Region: Sie steht dauerhaft, auch im Startbild (`visible` gegen die unsichtbare
              Leiste) und bei ausgeschalteten Untertiteln (dann nur für Screenreader). Angesagt wird jedes neue Kapitel,
              der Satz aber nur, wenn er ohne Ton läuft – mit Ton spricht die KI-Stimme, der Screenreader nicht darüber.
              Die Schlüssel fügen je Kapitel und Satz neue Knoten ein; so kommt die Ansage auch, wenn ein Satz erst
              während des Laufs stumm wird (Ladefehler oder verweigerte Wiedergabe). */}
          <p
            aria-live="polite"
            className={cn('visible flex-1 text-center text-18 text-balance md:text-24 md:leading-snug', !untertitel && 'sr-only')}
          >
            {phase === 'laeuft' && schritt && (
              <>
                <span key={`kapitel-${schritt.kapitel}`} className="sr-only">
                  {texte.kapitel[schritt.kapitel]}
                </span>
                <span key={`satz-${index}-${stumm}`} aria-hidden={stumm ? undefined : true}>
                  {schritt.text}
                </span>
              </>
            )}
          </p>
          {pausiert && phase === 'laeuft' && (
            <span className="shrink-0 rounded-pill bg-warnung-toenung px-3 py-1 text-16 font-bold text-warnung">{texte.angehalten}</span>
          )}
        </div>
      </div>

      {/* Steuerung: schwebt über der Leiste, blendet sich in Ruhe aus – nicht, solange der Mauszeiger darauf steht oder
          ein Knopf darin den Tastaturfokus hat (has-focus-visible; ein Mausklick hält sie also nicht fest) */}
      <div
        role="toolbar"
        aria-label={texte.steuerung}
        lang={sprache}
        onFocus={wecken}
        onPointerEnter={() => setZeigerInSteuerung(true)}
        onPointerLeave={() => setZeigerInSteuerung(false)}
        className={cn(
          'absolute left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-lg bg-gruen-950/95 p-2 shadow-s3 transition-opacity duration-(--dauer-wechsel) motion-reduce:transition-none',
          steuerungSichtbar
            ? 'opacity-100'
            : 'pointer-events-none opacity-0 has-focus-visible:pointer-events-auto has-focus-visible:opacity-100',
          phase !== 'laeuft' && 'invisible',
        )}
        style={{ bottom: `calc(${leisteHoehe}px + var(--spacing) * 4)` }}
      >
        <span className="px-3 text-16 text-gruen-100">{schritt ? texte.kapitel[schritt.kapitel] : ''}</span>
        <Knopf label={texte.zurueck} onClick={() => springe(index - 1)} disabled={index === 0}>
          <SkipBack aria-hidden className="size-5" />
        </Knopf>
        <Knopf label={pausiert ? texte.fortsetzen : texte.anhalten} onClick={pauseUmschalten} gross>
          {pausiert ? <Play aria-hidden className="size-6" /> : <Pause aria-hidden className="size-6" />}
        </Knopf>
        <Knopf label={texte.weiter} onClick={() => springe(index + 1)} disabled={index >= schritte.length - 1}>
          <SkipForward aria-hidden className="size-5" />
        </Knopf>
        <span aria-hidden className="mx-1 h-8 w-px bg-gruen-800" />
        <Knopf label={texte.untertitel} onClick={() => setUntertitel((u) => !u)} gedrueckt={untertitel}>
          {untertitel ? <Captions aria-hidden className="size-5" /> : <CaptionsOff aria-hidden className="size-5" />}
        </Knopf>
        <Knopf label={texte.vollbild} onClick={vollbildUmschalten} gedrueckt={vollbild}>
          {vollbild ? <Minimize aria-hidden className="size-5" /> : <Maximize aria-hidden className="size-5" />}
        </Knopf>
        <Knopf label={texte.beenden} onClick={beenden}>
          <X aria-hidden className="size-5" />
        </Knopf>
      </div>

      {phase === 'start' && <Startbild texte={start} starten={starten} fokusRef={startKnopfRef} vorwahl={vorwahl} />}

      {/* Abschlussbild als modaler Dialog: Er bekommt den Fokus („Noch einmal ansehen“), die Bühne dahinter ist inert */}
      {phase === 'ende' && (
        <div lang={sprache} className="absolute inset-0 z-30 flex items-center justify-center bg-gruen-950/85 p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="praesentation-ende-titel"
            aria-describedby="praesentation-ende-text"
            className="flex w-full max-w-(--container-dialog) flex-col items-center gap-6 rounded-lg bg-papier p-8 text-center text-tinte shadow-s3"
          >
            <h1 id="praesentation-ende-titel" className="font-display text-display-2 text-balance">
              {texte.ende.titel}
            </h1>
            <p id="praesentation-ende-text" className="text-20 text-tinte-2">
              {texte.ende.text}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                ref={nochmalRef}
                type="button"
                onClick={() => starten(sprache)}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-md bg-gruen-700 px-5 text-18 font-bold text-weiss hover:bg-gruen-800"
              >
                <RotateCcw aria-hidden className="size-5" />
                {texte.ende.nochmal}
              </button>
              <button
                type="button"
                onClick={zurAuswahl}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-rand bg-weiss px-5 text-18 font-bold text-tinte hover:bg-gruen-50"
              >
                <Languages aria-hidden className="size-5" />
                {texte.ende.andereSprache}
              </button>
              <a
                href={texte.ende.websiteZiel}
                className="inline-flex min-h-12 items-center gap-2 rounded-md border border-rand bg-weiss px-5 text-18 font-bold text-tinte no-underline hover:bg-gruen-50 hover:text-tinte"
              >
                {texte.ende.zurWebsite}
                <ArrowRight aria-hidden className="size-5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Ohne Ton (Ladefehler, verweigert) läuft der Satz stumm weiter; die Regie meldet es (`stumm`), der Untertitel
          wird dann angesagt */}
      <audio ref={tonRef} preload="auto" />
    </div>
  );
}

function Knopf({
  label,
  onClick,
  disabled,
  gross,
  gedrueckt,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  gross?: boolean;
  gedrueckt?: boolean;
  children: ReactNode;
}) {
  // Auf Tiefgrün ist der globale Fokusring (gruen-950) unsichtbar, darum `outline-weiss` – dauerhaft wie im Fuß
  // (Footer.tsx), nicht als focus-visible:
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={gedrueckt}
      disabled={disabled}
      onClick={onClick}
      // Ein Mausklick fokussiert die Knöpfe nicht: Sonst hielte eine spätere Taste (:focus-visible nach Tastendruck)
      // die Steuerung dauerhaft eingeblendet. Mit Tab erreichbar bleiben sie.
      onMouseDown={(e) => e.preventDefault()}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center rounded-md text-weiss outline-weiss hover:bg-gruen-800 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent',
        gross ? 'size-14 bg-gruen-700' : 'size-12',
      )}
    >
      {children}
    </button>
  );
}

function Startbild({
  texte,
  starten,
  fokusRef,
  vorwahl,
}: {
  texte: StartTexte;
  starten: (sprache: Sprache) => void;
  /** Sprachknopf, der den Fokus bekommt (zurück aus dem Abschlussbild, Direktstart ohne Ton): der vorgewählte, sonst der erste. */
  fokusRef: RefObject<HTMLButtonElement | null>;
  /** Direktstart ohne Erlaubnis für Ton: Diese Sprache ist gewählt und wartet auf einen Klick. */
  vorwahl: Sprache | null;
}) {
  return (
    <div className="absolute inset-0 z-30 overflow-y-auto bg-gruen-950">
      <main className="mx-auto flex min-h-full max-w-(--container-seitenkopf) flex-col justify-center gap-10 px-6 py-12">
        <div className="flex flex-col gap-4">
          <p className="text-18 font-bold tracking-wide text-gruen-100 uppercase">{texte.kicker}</p>
          <h1 className="font-display text-display-1 text-balance text-weiss">{texte.titel}</h1>
          <p className="max-w-(--container-einleitung) text-20 leading-einleitung text-gruen-100">{texte.einleitung}</p>
        </div>
        <section aria-labelledby="praesentation-sprache" className="flex flex-col gap-4">
          <h2 id="praesentation-sprache" className="text-20 font-bold text-weiss">
            {texte.waehlen}
          </h2>
          {vorwahl && (
            <p role="status" className="text-18 text-gruen-100">
              {texte.klick}
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Der Name des Knopfs ist sein ganzer Inhalt (Sprache, Dauer, „Vorstellung starten“) – ohne
                aria-describedby, sonst läse ein Screenreader die Dauer zweimal. Fokusring hell auf Tiefgrün (outline-weiss). */}
            {SPRACHEN.map((spr) => (
              <button
                key={spr}
                ref={spr === (vorwahl ?? SPRACHEN[0]) ? fokusRef : undefined}
                type="button"
                onClick={() => starten(spr)}
                className={cn(
                  'group flex cursor-pointer items-center justify-between gap-4 rounded-lg bg-weiss p-6 text-left text-tinte shadow-s2 outline-weiss transition-colors hover:bg-gruen-50',
                  spr === vorwahl && 'ring-4 ring-gruen-100',
                )}
              >
                <span className="flex flex-col gap-1">
                  <span lang={spr} className="font-display text-30">
                    {texte.sprachen[spr].name}
                  </span>
                  <span className="text-16 text-tinte-2">
                    {texte.sprachen[spr].dauer}
                    {texte.sprachen[spr].ohneTon && <span className="block text-warnung">{texte.ohneTon}</span>}
                  </span>
                </span>
                <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-pill bg-gruen-700 text-weiss group-hover:bg-gruen-800">
                  <Play aria-hidden className="size-6 translate-x-0.5" />
                  <span className="sr-only">{texte.starten}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
        <section aria-labelledby="praesentation-vorbereitung" className="flex flex-col gap-3 rounded-lg border border-gruen-800 p-6">
          <h2 id="praesentation-vorbereitung" className="text-18 font-bold text-weiss">
            {texte.vorbereitungTitel}
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-16 text-gruen-100">
            {texte.vorbereitung.map((punkt) => (
              <li key={punkt}>{punkt}</li>
            ))}
          </ul>
          <p className="mt-2 flex items-start gap-2 text-16 text-gruen-100">
            <AudioLines aria-hidden className="mt-0.5 size-5 shrink-0" />
            <span>
              {texte.kiHinweis}
              {texte.testHinweis ? ` ${texte.testHinweis}` : null}
            </span>
          </p>
        </section>
      </main>
    </div>
  );
}
