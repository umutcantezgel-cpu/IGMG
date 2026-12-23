import '@/app/gestaltung/tageslauf.css';
import { type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject, useEffect, useRef, useState } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { GEBETE, type Gebet, type Tageszeiten } from '@/lib/gebetszeiten/typen';
import { fuelle } from './zeiten';

export type TageslaufTexte = {
  /** Name des Reglers für Hilfstechnik */
  regler: string;
  /** „Stern ziehen“, neben der Uhrzeit im Ruhestand */
  hinweis: string;
  jetzt: string;
  vorschau: string;
  /** „zwischen {von} und {bis}“: nie der Name eines Gebets allein neben einer Uhrzeit, die nicht seine ist */
  zwischen: string;
};

const TAG = 1440;
/** Ohne Berührung kehrt der Stern nach dieser Zeit von selbst zurück */
const RUHE_MS = 20_000;
const uhr = (m: number) => `${String(Math.floor((m % TAG) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** „zwischen Asr und Maghrib“ */
export function zwischen(licht: Gebet, namen: Record<Gebet, string>, vorlage: string): string {
  const i = GEBETE.indexOf(licht);
  return fuelle(vorlage, { von: namen[licht], bis: namen[GEBETE[(i + 1) % GEBETE.length] ?? 'imsak'] });
}

/**
 * Den Tag mit dem Finger drehen (Welle 19, B3): Auf der Tageslinie sitzt der Stern bei „jetzt“. Für Tasten und Hilfstechnik
 * ist er ein natives Schiebefeld, Finger und Maus fassen den Stern selbst (`fasse`). Er folgt sofort, das Licht wechselt nur an
 * den Grenzen der sechs Zeiten (`onLicht`). Die Uhrzeiten kommen allein aus `zeiten`; das nächste Gebet rechnet unverändert die
 * Seite. Der Regler zählt Orte auf der Linie, nicht Minuten: Die offene Bahn ist breiter, als sie dauert, und der Stern bleibt
 * genau unter dem Finger. Am Telefon ist die Linie ein Band der sechs Himmel, dort gehören gleiche Wege zu gleichen Zeiten.
 */
export function Tageslauf({
  zeiten,
  minute,
  davor = false,
  namen,
  texte,
  vorschau,
  onLicht,
  onEnde,
  regler,
}: {
  zeiten: Tageszeiten;
  /** Minute des Tages in Wetzlar; null bis zur Hydrierung */
  minute: number | null;
  /** Der gezeigte Tag kommt erst noch: Der Stern wartet am Anfang der Linie, daneben steht weiter die echte Uhrzeit */
  davor?: boolean;
  namen: Record<Gebet, string>;
  texte: TageslaufTexte;
  /** Licht der Vorschau; null: Der Stern steht bei „jetzt“ */
  vorschau: Gebet | null;
  onLicht: (licht: Gebet) => void;
  onEnde: () => void;
  regler: RefObject<HTMLInputElement | null>;
}) {
  const haus = useRef<HTMLDivElement>(null);
  /** Linke Kanten der sechs Bahnen und das Ende, als Anteil der Breite; undefined: noch nicht gemessen, null: Telefon */
  const [bahnen, setBahnen] = useState<number[] | null>();
  const [ort, setOrt] = useState(0);
  /** Wert des Reglers, solange jemand den Stern hält: Er bleibt stehen, weil sonst bei jedem Schritt alle `main:has(…:valid)` rechnen */
  const [haelt, setHaelt] = useState<number | null>(null);
  const griff = useRef<{ versatz: number; breite: number; start: number; wartet: boolean; amStern: boolean } | null>(null);

  useEffect(() => {
    const linie = haus.current?.parentElement;
    if (!linie) return;
    const spalten = [...linie.querySelectorAll('.tagesbahn')];
    const wache = new ResizeObserver(() => {
      const r = linie.getBoundingClientRect();
      const k = spalten.map((s) => s.getBoundingClientRect());
      setBahnen(k[0] && k[0].width < r.width - 1 ? [...k.map((s) => (s.left - r.left) / r.width), 1] : null);
    });
    spalten.forEach((s) => wache.observe(s));
    return () => wache.disconnect();
  }, []);

  useEffect(() => {
    if (!vorschau || haelt !== null) return;
    const uhrwerk = setTimeout(onEnde, RUHE_MS);
    return () => clearTimeout(uhrwerk);
  }, [vorschau, haelt, ort, onEnde]);

  // Der Gebetstag beginnt mit Imsak: Minuten davor zählen zur Nacht des Vortags
  const beginn = minutenAus(zeiten.imsak);
  const von = [...GEBETE.map((g) => (minutenAus(zeiten[g]) - beginn + TAG) % TAG), TAG];
  const kanten = bahnen ?? von.map((m) => m / TAG);
  const lage = (reihe: number[], wert: number) =>
    Math.max(
      0,
      reihe.findLastIndex((r, i) => i < GEBETE.length && r <= wert),
    );
  const strecke = (a: number[], b: number[], wert: number) => {
    const i = lage(a, wert);
    return b[i]! + ((wert - a[i]!) / (a[i + 1]! - a[i]! || 1)) * (b[i + 1]! - b[i]!);
  };
  const ortZu = (m: number) => strecke(von, kanten, m);
  const minuteZu = (x: number) => Math.min(TAG - 1, Math.floor(strecke(kanten, von, x) + 0.001));

  const echt = minute === null ? null : davor ? 0 : (minute - beginn + TAG) % TAG;
  const x = vorschau ? ort : echt === null ? null : ortZu(echt);
  const tagMinute = vorschau ? minuteZu(ort) : (echt ?? 0);
  const wartet = davor && !vorschau;
  const zeit = uhr(wartet && minute !== null ? minute : beginn + tagMinute);
  const zieheZu = (neu: number) => {
    setOrt(neu);
    onLicht(GEBETE[lage(von, minuteZu(neu))]!);
  };
  const taste = (e: KeyboardEvent) => {
    const schritt = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6 }[e.key];
    if (e.key === 'Escape' && vorschau) onEnde();
    else if (e.key === 'Home') zieheZu(0);
    else if (e.key === 'End') zieheZu(ortZu(TAG - 1));
    else if (schritt) {
      // Auf volle zehn Minuten der Uhr, danach in Zehnerschritten
      const uhrzeit = beginn + tagMinute;
      const voll = schritt > 0 ? Math.floor(uhrzeit / 10) : Math.ceil(uhrzeit / 10);
      zieheZu(ortZu(Math.min(TAG - 1, Math.max(0, (voll + schritt) * 10 - beginn))));
    } else return;
    e.preventDefault();
  };
  const anOrt = (e: PointerEvent) => Math.min(1, Math.max(0, (e.clientX - (griff.current?.versatz ?? 0)) / (griff.current?.breite || 1)));
  const fasse = (e: PointerEvent<HTMLElement>) => {
    const r = haus.current?.getBoundingClientRect();
    if (!r || x === null || e.button !== 0) return;
    // Wer den Stern selbst greift, behält ihn genau dort unter dem Finger; daneben kommt er herbei
    const daneben = e.clientX - r.left - x * r.width;
    const amStern = Math.abs(daneben) <= 28;
    // Ein Finger kann hier auch nur zum Rollen aufsetzen: Erst wenn er seitlich geht oder tippt, bewegt sich der Stern
    const wartet = e.pointerType === 'touch';
    griff.current = { versatz: r.left + (amStern ? daneben : 0), breite: r.width, start: e.clientX, wartet, amStern };
    e.currentTarget.setPointerCapture(e.pointerId);
    regler.current?.focus({ preventScroll: true });
    setHaelt(Math.round(x * TAG));
    if (!wartet && !amStern) zieheZu(anOrt(e));
  };
  const ziehe = (e: PointerEvent) => {
    const g = griff.current;
    if (!g || (g.wartet && Math.abs(e.clientX - g.start) < 5) || (g.wartet === false && e.clientX === g.start)) return;
    g.wartet = false;
    zieheZu(anOrt(e));
  };
  const lasse = (e: PointerEvent) => {
    const g = griff.current;
    if (g?.wartet && !g.amStern && e.type === 'pointerup') zieheZu(anOrt(e));
    griff.current = null;
    setHaelt(null);
  };

  const da = x !== null && bahnen !== undefined;
  const stil = x === null ? undefined : ({ '--x': x.toFixed(5) } as CSSProperties);
  const zustand = vorschau ? '' : undefined;
  return (
    <>
      {da ? <span aria-hidden data-vorschau={zustand} className="tageslauf-schein" style={stil} /> : null}
      <div ref={haus} data-vorschau={zustand} className="tageslauf" style={stil}>
        <span aria-hidden className="tageslauf-band">
          {GEBETE.map((g, i) => (
            <span key={g} data-licht={g} className="bg-linear-to-r from-licht-1 to-licht-2" style={{ flexGrow: von[i + 1]! - von[i]! }} />
          ))}
        </span>
        {da ? (
          <>
            <input
              ref={regler}
              type="range"
              min={0}
              max={TAG}
              value={haelt ?? Math.round(x * TAG)}
              aria-label={texte.regler}
              aria-valuetext={`${vorschau ? texte.vorschau : texte.jetzt}: ${zeit}${wartet ? '' : `, ${zwischen(GEBETE[lage(von, tagMinute)]!, namen, texte.zwischen)}`}`}
              onChange={(e) => zieheZu(Number(e.target.value) / TAG)}
              onKeyDown={taste}
              className="tageslauf-regler"
            />
            {vorschau && echt !== null ? (
              <span aria-hidden className="tageslauf-ort" style={{ '--x': ortZu(echt).toFixed(5) } as CSSProperties}>
                <Achtstern className="tageslauf-echt" />
              </span>
            ) : null}
            <span aria-hidden className="tageslauf-ort">
              <Achtstern className="tageslauf-stern" />
            </span>
            <span
              aria-hidden
              className="tageslauf-griff"
              onPointerDown={fasse}
              onPointerMove={ziehe}
              onPointerUp={lasse}
              onPointerCancel={lasse}
            />
            <span aria-hidden className="tageslauf-schild">
              {vorschau ? null : `${texte.jetzt} `}
              <span className="zeit">{zeit}</span>
              {vorschau ? null : <span className="tageslauf-hinweis">{texte.hinweis}</span>}
            </span>
          </>
        ) : null}
      </div>
    </>
  );
}
