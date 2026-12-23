'use client';

import {
  ArrowRight,
  AudioLines,
  Captions,
  CaptionsOff,
  Languages,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import { LadeStern } from '@/components/website/ornament/LadeStern';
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
 * Hervorhebung: 5-px-Ring in Gold mit dunkler Kontur (auf hellen wie dunklen Seiten sichtbar) und gedämpfte Umgebung über
 * einen Schatten bis an den Rand – immer in der dunklen Tinte des Tages, nachts stärker (`--marke-daempfung`, nacht.css).
 */
const MARKE_SCHATTEN =
  '0 0 0 5px var(--color-gold), 0 0 0 7px var(--color-gruen-950), 0 0 0 200vmax color-mix(in srgb, var(--tag-tinte) var(--marke-daempfung), transparent)';

/** Zweite Wege im Abschlussbild: Kontur in der Schriftfarbe des Himmels, auf Zeigen gefüllt. */
const ENDE_KNOPF =
  'inline-flex min-h-16 druck items-center gap-3 rounded-pill border-2 border-licht-text px-8 text-20 font-bold text-licht-text outline-licht-text transition-colors duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1';

/** Die beiden Sprachen als glasierte Platten (ADR 0055). */
const PLATTE: Record<Sprache, { flaeche: string; stern: string }> = {
  de: { flaeche: 'bg-zypresse text-weiss', stern: 'bg-gold text-tinte' },
  tr: { flaeche: 'bg-salbei text-weiss', stern: 'bg-weiss text-gruen-700' },
};

/** Kapitel mit ihrem ersten Satz und der Zahl ihrer Sätze, in der Reihenfolge des Ablaufs. */
function kapitelStuecke(schritte: readonly AblaufSchritt[]): { ab: number; saetze: number }[] {
  const stuecke: { ab: number; saetze: number; kapitel: number }[] = [];
  schritte.forEach((s, i) => {
    const letztes = stuecke[stuecke.length - 1];
    if (letztes?.kapitel === s.kapitel) letztes.saetze += 1;
    else stuecke.push({ ab: i, saetze: 1, kapitel: s.kapitel });
  });
  return stuecke;
}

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
  himmel,
}: {
  /** Himmel im Licht der Tageszeit hinter Start- und Abschlussbild (Server-Baustein) */
  himmel: ReactNode;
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
  const ruheRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ladeUhrRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nochmalRef = useRef<HTMLButtonElement>(null);
  const startKnopfRef = useRef<HTMLButtonElement>(null);
  const gelaufenRef = useRef(false);

  const schritte = ablaeufe[sprache];
  const schritt = schritte[index];
  const texte = spieler[sprache];

  // Höhe der Untertitel-Leiste: Die Bühne endet über ihr. Gemessen wird der Inhalt samt Fortschritt; die Leiste bleibt so hoch
  // wie beim längsten Satz bisher, sonst wechselte die Seite im Rahmen mit jedem Satz ihre Größe. Neu gemessen wird, wenn sich
  // die Breite ändert oder die Untertitel an- und ausgehen.
  useEffect(() => {
    const inhalt = leisteRef.current;
    const fortschritt = inhalt?.previousElementSibling;
    if (!inhalt || !fortschritt) return;
    let breite = 0;
    const beobachter = new ResizeObserver(() => {
      const hoehe = inhalt.offsetHeight + fortschritt.clientHeight;
      const neu = inhalt.offsetWidth !== breite;
      breite = inhalt.offsetWidth;
      setLeisteHoehe((h) => (neu ? hoehe : Math.max(h, hoehe)));
    });
    beobachter.observe(inhalt);
    return () => beobachter.disconnect();
  }, [untertitel]);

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
            { links: 0, oben: 0, breite: rahmen.clientWidth, hoehe: rahmen.clientHeight },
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
      // Die Bühne endet über der Leiste, im Rahmen ist nichts verdeckt
      verdeckt: () => 0,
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
  /** Fortschritt als Fliesenreihe: ein Stück je Kapitel, so breit wie seine Sätze zählen, gefüllt bis zum laufenden Satz. */
  const stuecke = kapitelStuecke(schritte).map((k) => ({
    ...k,
    gefuellt: phase === 'ende' ? 1 : Math.min(1, Math.max(0, (index + 1 - k.ab) / k.saetze)),
  }));

  return (
    <div
      className={cn('fixed inset-0 overflow-hidden bg-gruen-950 text-weiss', phase === 'laeuft' && !steuerungSichtbar && 'cursor-none')}
      onPointerMove={phase === 'laeuft' ? wecken : undefined}
    >
      {/* Telefon-Szene: Die Fliesenwand der Tageszeit steht hinter dem Gerät, davor ein Stern als Sockel */}
      {phase === 'laeuft' && telefon ? (
        <div aria-hidden className="absolute inset-0 bg-licht-1">
          {himmel}
          <div
            className="absolute left-1/2 grid aspect-square -translate-1/2 place-items-center bg-gold sternform"
            style={{ top: `calc((100% - ${leisteHoehe}px) / 2)`, height: `calc((100% - ${leisteHoehe}px) * 1.02)` }}
          >
            <div className="size-[93%] bg-zypresse sternform" />
          </div>
        </div>
      ) : null}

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
                outline: `${TELEFON_GEHAEUSE}px solid var(--tag-tinte)`,
              }
            : {
                top: 0,
                width: '100%',
                height: `calc(100% - ${leisteHoehe}px)`,
                borderRadius: 0,
                outline: '0 solid var(--tag-tinte)',
              }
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
          <span ref={wellenRef} className="absolute -top-5 -left-5 size-10 rounded-pill bg-gold/70 opacity-0" />
          {/* Weiße Fläche mit dunkler Kontur: auf hellen wie dunklen Seiten sichtbar, ohne Schatten */}
          <svg width="28" height="28" viewBox="0 0 24 24" className="relative">
            <path
              d="M4 2.5 L4 19 L8.6 14.9 L11.6 21.5 L14.6 20.2 L11.7 13.7 L17.8 13.4 Z"
              fill="var(--color-weiss)"
              stroke="var(--tag-tinte)"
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
            <LadeStern className="size-4" />
            <span lang={sprache}>{texte.laedt}</span>
          </span>
        )}
      </div>

      {/* Untertitel-Leiste mit Fortschritt und Kennzeichnung der künstlichen Stimme */}
      <div
        lang={sprache}
        data-praesentation="leiste"
        className={cn('absolute inset-x-0 bottom-0 z-10 flex flex-col bg-gruen-950', phase === 'start' && 'invisible')}
        style={{ minHeight: leisteHoehe }}
      >
        <div aria-hidden className="flex gap-1">
          {stuecke.map((k) => (
            <span key={k.ab} className="relative h-2 min-w-0 basis-0 bg-gruen-800" style={{ flexGrow: k.saetze }}>
              <span
                className="relative block h-full bg-gold transition-[width] duration-(--dauer-wechsel) motion-reduce:transition-none"
                style={{ width: `${k.gefuellt * 100}%` }}
              >
                {/* Der Stern sitzt am laufenden Satz und dreht sich je Satz um eine Achtelwendung weiter */}
                {k.gefuellt > 0 && index >= k.ab && index < k.ab + k.saetze && phase === 'laeuft' ? (
                  <span
                    className="absolute top-1/2 right-0 z-10 size-8 translate-x-1/2 -translate-y-1/2 bg-gruen-950 sternform motion-safe:transition-[rotate] motion-safe:duration-(--dauer-wechsel)"
                    style={{ rotate: `${index * 22.5}deg` }}
                  >
                    <span className="absolute inset-1 bg-gold sternform" />
                  </span>
                ) : null}
              </span>
            </span>
          ))}
        </div>
        <div
          ref={leisteRef}
          className="m-auto flex min-h-24 w-full max-w-(--container-inhalt) items-center gap-4 px-4 py-4 max-md:flex-col max-md:gap-2 md:px-8"
        >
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
            className={cn(
              // Zwei Zeilen (am Telefon vier) haben immer Platz; sehr lange Sätze stehen etwas kleiner
              'visible text-center text-20 font-bold text-balance max-md:w-full md:flex-1 md:leading-snug',
              (schritt?.text.length ?? 0) > 130 ? 'md:text-24' : 'md:text-30',
              untertitel ? 'flex min-h-[4lh] flex-col justify-center md:min-h-21' : 'sr-only',
            )}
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
          'absolute left-1/2 z-20 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-pill bg-gruen-950 p-2 shadow-s3 ring-1 ring-gruen-100/30 transition-opacity duration-(--dauer-wechsel) motion-reduce:transition-none',
          steuerungSichtbar
            ? 'opacity-100'
            : 'pointer-events-none opacity-0 has-focus-visible:pointer-events-auto has-focus-visible:opacity-100',
          phase !== 'laeuft' && 'invisible',
        )}
        style={{ bottom: `calc(${leisteHoehe}px + var(--spacing) * 4)` }}
      >
        <span className="px-5 text-18 font-bold text-weiss">{schritt ? texte.kapitel[schritt.kapitel] : ''}</span>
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

      {phase === 'laeuft' ? null : <div className="absolute inset-0 z-20 bg-licht-1">{himmel}</div>}
      {phase === 'start' && <Startbild texte={start} starten={starten} fokusRef={startKnopfRef} vorwahl={vorwahl} />}

      {/* Abschlussbild als modaler Dialog: Er bekommt den Fokus („Noch einmal ansehen“), die Bühne dahinter ist inert */}
      {phase === 'ende' && (
        <div
          lang={sprache}
          role="dialog"
          aria-modal="true"
          aria-labelledby="praesentation-ende-titel"
          aria-describedby="praesentation-ende-text"
          className="absolute inset-0 z-30 overflow-y-auto text-licht-text"
        >
          <div className="mx-auto flex min-h-full max-w-(--container-inhalt) flex-col justify-center gap-8 px-6 pt-12 pb-40 md:px-8">
            <h1 id="praesentation-ende-titel" className="max-w-4xl text-buehne leading-none font-bold text-balance">
              {texte.ende.titel}
            </h1>
            <p id="praesentation-ende-text" className="max-w-(--container-einleitung) text-24 leading-snug">
              {texte.ende.text}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                ref={nochmalRef}
                type="button"
                onClick={() => starten(sprache)}
                className="inline-flex min-h-16 druck cursor-pointer items-center gap-3 rounded-pill bg-licht-knopf px-8 text-20 font-bold text-licht-knopf-text outline-licht-text"
              >
                <RotateCcw aria-hidden className="size-6" />
                {texte.ende.nochmal}
              </button>
              <button type="button" onClick={zurAuswahl} className={cn(ENDE_KNOPF, 'cursor-pointer')}>
                <Languages aria-hidden className="size-6" />
                {texte.ende.andereSprache}
              </button>
              <a href={texte.ende.websiteZiel} className={cn(ENDE_KNOPF, 'no-underline')}>
                {texte.ende.zurWebsite}
                <ArrowRight aria-hidden className="size-6" />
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
        'inline-flex cursor-pointer items-center justify-center rounded-pill outline-weiss transition-colors duration-(--dauer-rueckmeldung) disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent',
        gross ? 'size-14 bg-gold text-tinte hover:bg-weiss' : 'size-12 text-weiss hover:bg-gruen-800',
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
    <div className="absolute inset-0 z-30 overflow-y-auto text-licht-text">
      <main
        data-wand=""
        className="mx-auto flex min-h-full max-w-(--container-inhalt) flex-col justify-center gap-10 px-4 pt-10 pb-24 md:px-8"
      >
        <div className="flex flex-col gap-5">
          <p className="text-20 font-bold">{texte.kicker}</p>
          <h1 className="max-w-5xl text-buehne leading-none font-bold text-balance wand:max-w-none">{texte.titel}</h1>
          <p className="max-w-(--container-einleitung) text-20 leading-snug md:text-24">{texte.einleitung}</p>
        </div>
        <section aria-labelledby="praesentation-sprache" className="flex flex-col gap-4">
          <h2 id="praesentation-sprache" className="text-24 font-bold">
            {texte.waehlen}
          </h2>
          {vorwahl && (
            <p role="status" className="text-20">
              {texte.klick}
            </p>
          )}
          <div className="grid gap-1.5 md:grid-cols-2">
            {/* Der Name des Knopfs ist sein ganzer Inhalt (Sprache, Dauer, „Vorstellung starten“) – ohne
                aria-describedby, sonst läse ein Screenreader die Dauer zweimal. Fokusring in der Schriftfarbe des Himmels. */}
            {SPRACHEN.map((spr) => (
              <button
                key={spr}
                ref={spr === (vorwahl ?? SPRACHEN[0]) ? fokusRef : undefined}
                type="button"
                onClick={() => starten(spr)}
                className={cn(
                  'group flex min-h-40 druck cursor-pointer items-center justify-between gap-4 p-6 text-left outline-licht-text first:rounded-t-lg last:rounded-b-lg md:p-8 md:first:rounded-l-lg md:first:rounded-tr-none md:last:rounded-r-lg md:last:rounded-bl-none',
                  PLATTE[spr].flaeche,
                  spr === vorwahl && 'ring-8 ring-gold',
                )}
              >
                <span className="flex flex-col gap-2">
                  <span lang={spr} className="font-display text-48 leading-none font-bold">
                    {texte.sprachen[spr].name}
                  </span>
                  <span className="text-20">
                    {texte.sprachen[spr].dauer}
                    {texte.sprachen[spr].ohneTon && <span className="block font-bold">{texte.ohneTon}</span>}
                  </span>
                </span>
                <span
                  className={cn(
                    'inline-flex size-24 shrink-0 items-center justify-center transition-transform duration-(--dauer-geste) ease-feder sternform motion-safe:group-hover:rotate-45',
                    PLATTE[spr].stern,
                  )}
                >
                  <Play
                    aria-hidden
                    className="size-9 translate-x-0.5 fill-current transition-transform duration-(--dauer-geste) ease-feder motion-safe:group-hover:-rotate-45"
                  />
                  <span className="sr-only">{texte.starten}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
        <section aria-labelledby="praesentation-vorbereitung" className="flex flex-col gap-4">
          <h2 id="praesentation-vorbereitung" className="text-24 font-bold">
            {texte.vorbereitungTitel}
          </h2>
          <ul className="grid gap-x-8 gap-y-5 md:grid-cols-3">
            {texte.vorbereitung.map((punkt) => (
              <li key={punkt} className="border-t-2 border-licht-text pt-3 text-18 leading-snug">
                {punkt}
              </li>
            ))}
          </ul>
          <p className="flex max-w-(--container-einleitung) items-start gap-2 text-18">
            <AudioLines aria-hidden className="mt-0.5 size-6 shrink-0" />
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
