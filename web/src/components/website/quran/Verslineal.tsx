'use client';

import './verslineal.css';
import { ChevronLeft, ChevronRight, Undo2, X } from 'lucide-react';
import { type CSSProperties, useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { fuelle, type LeserTexte } from './leser-typen';
import { springeZumVers } from './verssprung';

type Strich = { id: string; nr: number; name: string; neueSure: boolean };

/** Alle Verse der Seite in Lesefolge; im Cüz trägt jeder den Namen seiner Sure. */
function verseVon(c: HTMLElement): Strich[] {
  let zuvor = '';
  return [...c.querySelectorAll<HTMLElement>('.vers')].map((li) => {
    const liste = li.closest<HTMLElement>('[data-sure]');
    const sure = liste?.dataset.sure ?? '';
    const neueSure = zuvor !== '' && sure !== zuvor;
    zuvor = sure;
    const name = document.getElementById(liste?.getAttribute('aria-labelledby') ?? '')?.textContent ?? '';
    return { id: li.id, nr: Number(li.dataset.v), name, neueSure };
  });
}

/** Der Sprung läuft über die Adresse (`folgeAdresse`), ohne einen Schritt für die Zurück-Taste. */
function geheZu(c: HTMLElement, id: string) {
  if (window.location.hash === `#${id}`) {
    springeZumVers(c);
    return;
  }
  window.history.replaceState(window.history.state, '', `#${id}`);
  if (!window.navigation) window.dispatchEvent(new Event('hashchange'));
}

/**
 * Das Verslineal (Welle 24): Al-Baqara ist am Telefon über hundert Bildschirme hoch. Der Stern in der Leiste öffnet am unteren Rand
 * ein Lineal, das von rechts nach links läuft wie der Text; wer den Finger hebt, ist beim Vers. Gezogen wird ein gewöhnlicher
 * Regler, Tasten und Vorlesehilfen kommen damit von selbst. Der goldene Stern bleibt, wo zuletzt gelesen wurde.
 */
export default function Verslineal({
  behaelter,
  start,
  texte,
  onZu,
}: {
  behaelter: HTMLElement;
  /** Vers, der beim Öffnen gelesen wurde */
  start: HTMLElement | null;
  texte: LeserTexte['leser']['sprung'];
  onZu: () => void;
}) {
  const [verse] = useState(() => verseVon(behaelter));
  const [von] = useState(() =>
    Math.max(
      0,
      verse.findIndex((v) => v.id === start?.id),
    ),
  );
  const [wert, setWert] = useState(von);
  const [weg, setWeg] = useState(false);
  const [zieht, setZieht] = useState(false);
  const blatt = useRef<HTMLDivElement>(null);
  const regler = useRef<HTMLInputElement>(null);
  const titelId = useId();
  const letzter = verse.length - 1;
  const jetzt = verse[wert]!;
  const imCuz = jetzt.name !== '';

  const springe = (i: number) => {
    const ziel = Math.min(letzter, Math.max(0, i));
    setWert(ziel);
    setWeg(ziel !== von);
    geheZu(behaelter, verse[ziel]!.id);
  };
  const losgelassen = useEffectEvent(() => springe(Number(regler.current?.value ?? 1) - 1));

  useEffect(() => {
    const el = blatt.current;
    const r = regler.current;
    if (!el || !r) return;
    if (!el.matches(':popover-open')) el.showPopover();
    r.focus({ preventScroll: true });
    // `change` des Browsers: erst beim Loslassen (React meldet es schon beim Ziehen)
    const los = () => losgelassen();
    r.addEventListener('change', los);
    return () => r.removeEventListener('change', los);
  }, []);

  // Viele Verse: nur jeder fünfte oder zehnte bekommt einen Strich, genau wird es mit den Knöpfen
  const schritt = verse.length < 100 ? 1 : verse.length <= 300 ? 5 : 10;
  const zahlen = verse.length < 100 ? 10 : 50;
  const x = (i: number) => letzter - i;
  const strich = (wahl: (v: Strich) => boolean, hoch: number) => verse.map((v, i) => (wahl(v) ? `M${x(i)} 24V${24 - hoch}` : '')).join('');
  const ort = (i: number) => ({ '--p': letzter ? i / letzter : 0 }) as CSSProperties;
  const stand = imCuz ? `${jetzt.name}, ${texte.wort} ${jetzt.nr}` : fuelle(texte.stand, { nr: jetzt.nr, alle: verse.length });

  return (
    <div
      ref={blatt}
      popover="auto"
      role="dialog"
      aria-labelledby={titelId}
      onToggle={(e) => {
        if (e.newState === 'closed') onZu();
      }}
      className="verslineal"
    >
      {weg ? (
        <button
          type="button"
          onClick={() => {
            springe(von);
            // Der Knopf verschwindet mit dem Tipp
            regler.current?.focus({ preventScroll: true });
          }}
          className="verslineal-zurueck"
        >
          <Undo2 aria-hidden className="size-5" />
          {fuelle(texte.zurueck, { nr: verse[von]!.nr })}
        </button>
      ) : null}
      <div className="flex items-center gap-3">
        <p id={titelId} className="min-w-0 flex-1 leading-tight">
          {imCuz ? <span className="block truncate text-16">{jetzt.name}</span> : null}
          <b className="font-display text-24 tabular-nums md:text-30">
            {imCuz ? `${texte.wort} ${jetzt.nr}` : fuelle(texte.stand, { nr: jetzt.nr, alle: verse.length })}
          </b>
        </p>
        <button type="button" onClick={() => blatt.current?.hidePopover()} className="verslineal-knopf">
          <X aria-hidden className="size-6" />
          <span className="sr-only">{texte.fertig}</span>
        </button>
      </div>
      <div className="flex items-end gap-2">
        {/* Der Text läuft nach links: Links geht es weiter */}
        <button type="button" disabled={wert >= letzter} onClick={() => springe(wert + 1)} className="verslineal-knopf">
          <ChevronLeft aria-hidden className="size-6" />
          <span className="sr-only">{texte.naechster}</span>
        </button>
        <div data-zieht={zieht || undefined} className="verslineal-bahn" style={ort(wert)}>
          <svg aria-hidden viewBox={`0 0 ${Math.max(1, letzter)} 24`} preserveAspectRatio="none">
            <path d={strich((v) => v.nr % schritt === 0 && v.nr % 10 !== 0, 7)} />
            <path d={strich((v) => v.nr % 10 === 0 && v.nr % zahlen !== 0, 12)} />
            <path d={strich((v) => v.nr % zahlen === 0, 18)} />
            <path d={strich((v) => v.neueSure, 24)} className="verslineal-sure" />
          </svg>
          {imCuz
            ? null
            : verse.map((v, i) =>
                v.nr % zahlen === 0 && letzter - i > zahlen / 5 ? (
                  <span key={v.id} aria-hidden data-halb={v.nr % (zahlen * 2) ? '' : undefined} className="verslineal-zahl" style={ort(i)}>
                    {v.nr}
                  </span>
                ) : null,
              )}
          <span aria-hidden className="verslineal-gelesen sternform" style={ort(von)} />
          <span aria-hidden className="verslineal-finger">
            {[1, 2, 3, 2, 1].map((h, i) => (
              <i key={i} style={{ '--h': h } as CSSProperties} />
            ))}
          </span>
          <input
            ref={regler}
            type="range"
            dir="rtl"
            min={1}
            max={verse.length}
            value={wert + 1}
            aria-label={texte.regler}
            aria-valuetext={stand}
            onChange={(e) => setWert(Number(e.target.value) - 1)}
            onPointerDown={() => setZieht(true)}
            onPointerUp={() => setZieht(false)}
            onPointerCancel={() => setZieht(false)}
          />
        </div>
        <button type="button" disabled={wert <= 0} onClick={() => springe(wert - 1)} className="verslineal-knopf">
          <ChevronRight aria-hidden className="size-6" />
          <span className="sr-only">{texte.vorheriger}</span>
        </button>
      </div>
    </div>
  );
}
