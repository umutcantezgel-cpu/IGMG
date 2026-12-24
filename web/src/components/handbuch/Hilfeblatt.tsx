'use client';

import '@/app/gestaltung/handbuch.css';
import { X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { lazy, type PointerEvent, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ORTE_VERWALTUNG, type Orte, ortZu } from '@/lib/handbuch/orte';
import {
  type Blatthoehe,
  type Blattstand,
  merkeHerkunft,
  raeumeSterne,
  setzeBlatt,
  sichtbaresBand,
  tasteAn,
  useBlattstand,
} from './blattstand';
import type { Blatttexte, Kapiteltexte } from './texte';

const Blattinhalt = lazy(() => import('./Blattinhalt'));

/** Etwas liegt über der Seite (Fenster, Menü, Auswahl): Dann gehört Escape ihm */
const etwasOffen = () =>
  document.querySelector('dialog[open], [role="dialog"][data-state="open"], [role="menu"][data-state="open"], [role="listbox"]') !== null ||
  document.querySelector('[popover]:popover-open') !== null;

const schreibt = (e: EventTarget | null) =>
  e instanceof HTMLElement && (e.isContentEditable || e.matches('input, textarea, select, [role="textbox"], [role="combobox"]'));

const STUFEN: readonly Blatthoehe[] = ['klein', 'halb', 'gross'];

/**
 * Das Blatt „So geht das“. Es liegt im Layout, damit es beim Seitenwechsel offen bleibt und zum Kapitel der neuen Seite blättert.
 * Nicht modal: Daneben schreibt man im Formular weiter. Breite Schirme rücken die Seite zur Seite (`html[data-hilfeblatt]` in
 * handbuch.css), am Telefon kommt es von unten und lässt sich am Griff ziehen. Das Kapitel lädt erst beim Öffnen.
 */
export function Hilfeblatt({
  orte = ORTE_VERWALTUNG,
  regal,
  quelle = `${regal}/blatt`,
  texte,
  kapiteltexte,
}: {
  /** Kapitel zu jeder Seite */
  orte?: Orte;
  /** Adresse des Regals; darunter liegen die Bände */
  regal: string;
  /** GET-Route, die ein Kapitel liefert */
  quelle?: string;
  texte: Blatttexte;
  kapiteltexte: Kapiteltexte;
}) {
  const stand = useBlattstand();
  const { hoehe } = stand;
  const pfad = usePathname();
  // Im Regal und in den Bänden steht das Handbuch schon da: Das Blatt wartet, bis man auf eine andere Seite geht
  const imRegal = pfad.startsWith(regal);
  // Ebenso auf einer Seite, zu der es kein Kapitel gibt
  const offen = stand.offen && !imRegal && ortZu(orte, pfad) !== undefined;
  useEffect(() => {
    if (!imRegal) merkeHerkunft(pfad);
  }, [imRegal, pfad]);
  const blatt = useRef<HTMLElement>(null);
  const titel = useRef<HTMLHeadingElement>(null);
  const ebene = useRef<HTMLDivElement>(null);
  // Einmal aufgeschlagen, bleibt das Kapitel stehen, solange das Blatt hinausgeht
  const [gebraucht, setGebraucht] = useState(false);
  if (offen && !gebraucht) setGebraucht(true);

  // Vor dem Zeichnen: Seite und Blatt rücken im selben Bild
  useLayoutEffect(() => {
    if (!offen) return;
    const html = document.documentElement;
    html.dataset.hilfeblatt = hoehe;
    return () => {
      delete html.dataset.hilfeblatt;
    };
  }, [offen, hoehe]);

  // Wer es gerade geöffnet hat, steht im Blatt; ein wiederhergestelltes Blatt nimmt niemandem den Fokus
  const vorher = useRef<Blattstand>(undefined);
  useEffect(() => {
    const alt = vorher.current;
    vorher.current = { offen, hoehe };
    if (!alt || alt.offen === offen) return;
    if (offen) titel.current?.focus({ preventScroll: true });
    else {
      raeumeSterne();
      if (blatt.current?.contains(document.activeElement) || document.activeElement === document.body)
        sichtbaresBand()?.focus({ preventScroll: true });
    }
  }, [offen, hoehe]);

  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '?') {
        if (schreibt(e.target) || etwasOffen() || !tasteAn() || !(offen || sichtbaresBand())) return;
        e.preventDefault();
        setzeBlatt({ offen: !offen, hoehe: 'halb' });
      } else if (e.key === 'Escape' && offen && !etwasOffen()) {
        // Zuerst gehen die Sternchen, dann das Blatt
        if (!raeumeSterne()) setzeBlatt({ offen: false });
      }
    };
    document.addEventListener('keydown', taste);
    return () => document.removeEventListener('keydown', taste);
  }, [offen]);

  // Ziehen am Griff (nur, wo das Blatt von unten kommt): folgt dem Finger, rastet in der nächsten Stufe ein
  const zug = useRef<{ y: number; start: number; zeit: number; bewegt: boolean }>(undefined);
  const lageVon = () => Number.parseFloat(getComputedStyle(blatt.current!).translate.split(' ')[1] ?? '0') || 0;
  const packe = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0 || !matchMedia('(width < 64rem)').matches) return;
    if ((e.target as Element).closest('[data-knopf]')) return;
    zug.current = { y: e.clientY, start: lageVon(), zeit: e.timeStamp, bewegt: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const ziehe = (e: PointerEvent<HTMLDivElement>) => {
    const z = zug.current;
    const b = blatt.current;
    if (!z || !b) return;
    if (!z.bewegt && Math.abs(e.clientY - z.y) < 6) return;
    z.bewegt = true;
    b.dataset.zieht = '';
    b.style.setProperty('--hb-lage', `${Math.max(0, z.start + e.clientY - z.y)}px`);
  };
  const lasse = (e: PointerEvent<HTMLDivElement>) => {
    const z = zug.current;
    const b = blatt.current;
    zug.current = undefined;
    if (!z || !b) return;
    delete b.dataset.zieht;
    const lage = z.bewegt ? Math.max(0, z.start + e.clientY - z.y) : 0;
    b.style.removeProperty('--hb-lage');
    // Kein Zug, nur ein Tipp auf den Kopf: eine Stufe größer, von ganz groß zurück auf halb
    if (!z.bewegt) return e.type === 'pointerup' ? setzeBlatt({ hoehe: hoehe === 'halb' ? 'gross' : 'halb' }) : undefined;
    // Der Schwung zählt mit: Ein kurzer Wisch reicht bis zur nächsten Stufe
    const schwung = ((e.clientY - z.y) / Math.max(1, e.timeStamp - z.zeit)) * 180;
    // Was unter dem Blatt stehen bleibt (die Leiste von „Mein Bereich“), zählt nicht als Sicht
    const kopf = e.currentTarget.offsetHeight;
    const fuss = innerHeight - Math.min(innerHeight, document.querySelector('.meine-leiste')?.getBoundingClientRect().top ?? innerHeight);
    const sicht = b.offsetHeight - lage - schwung - fuss;
    if (sicht < kopf * 0.5) return setzeBlatt({ offen: false });
    const masse: Record<Blatthoehe, number> = { klein: kopf, halb: innerHeight / 2 - fuss, gross: b.offsetHeight - fuss };
    setzeBlatt({ hoehe: STUFEN.reduce((a, c) => (Math.abs(masse[c] - sicht) < Math.abs(masse[a] - sicht) ? c : a)) });
  };

  return (
    <>
      {/* Hier hängen die Sternchen von „Zeig es mir“ (`zeigen.ts`), absolut im Dokument */}
      <div ref={ebene} aria-hidden className="hb-ebene print:hidden" />
      <aside
        ref={blatt}
        id="hilfeblatt"
        aria-labelledby="hilfeblatt-titel"
        data-offen={offen ? '' : undefined}
        data-hoehe={hoehe}
        inert={!offen}
        className="hb-blatt print:hidden"
      >
        <div className="hb-blattkopf" onPointerDown={packe} onPointerMove={ziehe} onPointerUp={lasse} onPointerCancel={lasse}>
          <button
            type="button"
            data-griff=""
            onClick={(e) => {
              // Finger und Maus beantwortet `lasse`, hier nur die Taste
              if (e.detail === 0) setzeBlatt({ hoehe: hoehe === 'gross' ? 'halb' : 'gross' });
            }}
            className="hb-griff"
          >
            <span className="sr-only">{hoehe === 'gross' ? texte.kleiner : texte.groesser}</span>
          </button>
          <h2 ref={titel} id="hilfeblatt-titel" tabIndex={-1}>
            {texte.band}
          </h2>
          <button type="button" data-knopf="" onClick={() => setzeBlatt({ offen: false })} className="hb-blattzu druck">
            <X aria-hidden className="size-6" />
            <span className="sr-only">{texte.schliessen}</span>
          </button>
        </div>
        <div className="hb-blattfeld">
          {gebraucht ? (
            <Suspense fallback={<p className="hb-laedt">{texte.laedt}</p>}>
              <Blattinhalt
                orte={orte}
                regal={regal}
                quelle={quelle}
                texte={texte}
                kapiteltexte={kapiteltexte}
                ebene={ebene}
                hoehe={hoehe}
              />
            </Suspense>
          ) : null}
        </div>
      </aside>
    </>
  );
}
