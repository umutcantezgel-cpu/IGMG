'use client';
'use no memo';

import '@/app/gestaltung/register.css';
import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { ReiterWort } from '@/components/website/ReiterWort';
import { ladeBewegung, merkeFeld } from '@/lib/gestaltung/spaeter';
import { klassen } from '@/lib/klassen';

export type TabSchluessel = 'heute' | 'ort' | 'monat' | 'qibla' | 'einstellungen';

const REIHENFOLGE: TabSchluessel[] = ['heute', 'ort', 'monat', 'qibla', 'einstellungen'];

/**
 * Tab-Leiste der Gebetszeiten (design/PrayerTimes.dc.html, Blatt S02). Nach dem WAI-ARIA-Muster „Tabs“:
 * Pfeiltasten wechseln den Tab, Pos1 und Ende springen an Anfang und Ende. Alle Panels sind bereits im
 * HTML; die inaktiven tragen `hidden`. Texte und Panels kommen als Props (K-12).
 *
 * Die Leiste ist immer einzeilig (Sichtabnahme Z-04, G-1; vorher brach sie auf 390 px in drei Zeilen um): Reicht der
 * Platz nicht, scrollt sie waagerecht mit Einrasten, ein Randverlauf zeigt, auf welcher Seite weitere Reiter liegen, und
 * der aktive Reiter wird in den Blick gescrollt (ohne die Seite zu bewegen).
 *
 * Unterstrich und Stern gleiten: der Strich zum aktiven Reiter, der Stern voraus zu dem unter Zeiger oder Fokus (CSS-Anker,
 * `reiter-…` in register.css). Ohne Anker trägt der aktive Reiter beides selbst.
 */
export function GebetszeitenTabs({
  ansichtAria,
  labels,
  panels,
  tag,
}: {
  ansichtAria: string;
  /** Der laufende Tag (JJJJ-MM-TT) */
  tag: string;
  labels: Record<TabSchluessel, string>;
  panels: Record<TabSchluessel, ReactNode>;
}) {
  const [aktiv, setAktiv] = useState<TabSchluessel>('heute');
  /** Seite, von der das neue Feld kommt (1 rechts, -1 links); 0 beim ersten Laden: Dann steht es sofort da (B-04). */
  const [seite, setSeite] = useState(0);
  const knoepfe = useRef<Partial<Record<TabSchluessel, HTMLButtonElement | null>>>({});
  const leiste = useRef<HTMLDivElement>(null);
  /** Liegen links bzw. rechts weitere Reiter außerhalb des Blicks? Steuert den Randverlauf. */
  const [rand, setRand] = useState({ links: false, rechts: false });
  /**
   * Panel folgt dem Reiter einen Render später (INP, Z-08): Der Klick zeichnet sofort den gewählten Reiter, das Aufdecken
   * des neuen Panels (Stil und Layout etwa der Monatstabellen) läuft danach als unterbrechbarer Render
   * (protokolle/C3-menue-inp.md).
   */
  const sichtbar = useDeferredValue(aktiv);
  /** Was unter den Reitern steht, rückt mit dem neuen Feld nach (`merkeFeld`): beim Klick gemerkt, mit dem Feld eingelöst */
  const huelle = useRef<HTMLDivElement>(null);
  const ruecke = useRef<(() => void) | undefined>(undefined);
  const nachOben = useRef(false);
  useEffect(ladeBewegung, []);
  useLayoutEffect(() => {
    // Wer in „Monatlich“ gerollt hat, bekommt das neue Feld unter der haftenden Reiterzeile von vorn
    const el = huelle.current;
    if (nachOben.current && el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
    nachOben.current = false;
    ruecke.current?.();
    ruecke.current = undefined;
  }, [sichtbar]);

  /** Randverlauf nach Scrollstand und Breite (nur Darstellung, kein Layout). */
  function pruefeRand() {
    const el = leiste.current;
    if (!el) return;
    const links = el.scrollLeft > 1;
    const rechts = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setRand((alt) => (alt.links === links && alt.rechts === rechts ? alt : { links, rechts }));
  }

  useEffect(() => {
    const el = leiste.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const beobachter = new ResizeObserver(() => pruefeRand());
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, []);

  // Aktiver Reiter vollständig in den Blick (nur die Leiste scrollt, nie die Seite); beim ersten Laden ohne Bewegung
  const ersterLauf = useRef(true);
  useEffect(() => {
    const el = leiste.current;
    const knopf = knoepfe.current[aktiv];
    const erster = ersterLauf.current;
    ersterLauf.current = false;
    if (!el || !knopf || el.scrollWidth <= el.clientWidth) return;
    // Etwas Luft, damit der Randverlauf den aktiven Reiter nicht trifft und der nächste noch hervorschaut
    const innen = 64;
    const links = knopf.offsetLeft - innen;
    const rechts = knopf.offsetLeft + knopf.offsetWidth + innen - el.clientWidth;
    const ziel = links < el.scrollLeft ? links : rechts > el.scrollLeft ? rechts : null;
    if (ziel === null) return;
    const ruhig = erster || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: ziel, behavior: ruhig ? 'instant' : 'smooth' });
  }, [aktiv]);

  // Die Seite kann Tage alt sein (Vorrat ohne Netz, Mitternacht): Die Marke „Heute“ der Monatstabellen steht am laufenden Tag
  useEffect(() => {
    const marke = document.querySelector('#gz-panel-monat tr[aria-current="date"]');
    if (marke?.getAttribute('data-tag') === tag) return;
    marke?.removeAttribute('aria-current');
    document.querySelector(`#gz-panel-monat tr[data-tag="${tag}"]`)?.setAttribute('aria-current', 'date');
  }, [tag]);

  // Getippt öffnet „Monatlich“ beim heutigen Tag: Die Seite rollt zu seiner Zeile, sobald die Tabelle dasteht. Mit den Pfeiltasten
  // bleibt sie stehen, dort wandert der Fokus noch durch die Reiter.
  const zuHeute = useRef(false);
  useEffect(() => {
    if (sichtbar !== 'monat' || !zuHeute.current) return;
    zuHeute.current = false;
    const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document
      .querySelector('#gz-panel-monat tr[aria-current="date"]')
      ?.scrollIntoView({ block: 'center', behavior: ruhig ? 'instant' : 'smooth' });
  }, [sichtbar]);

  function zeige(ziel: TabSchluessel) {
    if (ziel === aktiv) return;
    setSeite(REIHENFOLGE.indexOf(ziel) > REIHENFOLGE.indexOf(aktiv) ? 1 : -1);
    // Rollt die Seite gleich zum heutigen Tag, stimmte keine gemerkte Lage mehr
    nachOben.current = aktiv === 'monat' && (huelle.current?.getBoundingClientRect().top ?? 0) < 0;
    ruecke.current = zuHeute.current || nachOben.current ? undefined : merkeFeld(huelle.current);
    setAktiv(ziel);
  }

  function wechsle(ziel: TabSchluessel) {
    zeige(ziel);
    knoepfe.current[ziel]?.focus();
  }

  function tastatur(e: KeyboardEvent<HTMLDivElement>) {
    const position = REIHENFOLGE.indexOf(aktiv);
    const letzte = REIHENFOLGE.length - 1;
    let neu: number | null = null;
    if (e.key === 'ArrowRight') neu = position === letzte ? 0 : position + 1;
    else if (e.key === 'ArrowLeft') neu = position === 0 ? letzte : position - 1;
    else if (e.key === 'Home') neu = 0;
    else if (e.key === 'End') neu = letzte;
    if (neu === null) return;
    e.preventDefault();
    wechsle(REIHENFOLGE[neu]);
  }

  return (
    <div ref={huelle} className="flex flex-col gap-10 [--reiterzeile:4.5rem] md:gap-14 md:[--reiterzeile:5rem]">
      {/* Große Wörter auf einer durchgehenden Linie; die Linie liegt außen, damit der Randverlauf nur die Reiter erfasst. In „Monatlich“
          haftet die Zeile oben, der Tabellenkopf darunter (`--reiterzeile`, MonatsTabelle) */}
      <div
        className={klassen(
          'max-w-full print:hidden',
          sichtbar === 'monat'
            ? 'sticky top-0 z-20 before:absolute before:-inset-x-2 before:inset-y-0 before:-z-1 before:bg-papier'
            : 'relative',
        )}
      >
        <span aria-hidden className="absolute inset-x-0 bottom-3 h-0.5 bg-tinte" />
        <div
          ref={leiste}
          role="tablist"
          aria-label={ansichtAria}
          onKeyDown={tastatur}
          onScroll={pruefeRand}
          className={klassen(
            'relative -mx-1 flex snap-x snap-proximity scroll-px-1 scrollbar-none gap-x-7 overflow-x-auto overscroll-x-contain px-1 pt-1 pb-3 lg:gap-x-10',
            rand.links && rand.rechts ? 'mask-x-from-85%' : rand.rechts ? 'mask-r-from-85%' : rand.links ? 'mask-l-from-85%' : undefined,
          )}
        >
          {REIHENFOLGE.map((s) => {
            const on = s === aktiv;
            return (
              <button
                key={s}
                ref={(el) => {
                  knoepfe.current[s] = el;
                }}
                type="button"
                role="tab"
                id={`gz-tab-${s}`}
                aria-selected={on}
                aria-controls={`gz-panel-${s}`}
                tabIndex={on ? 0 : -1}
                onClick={() => {
                  zuHeute.current = s === 'monat' && aktiv !== s;
                  zeige(s);
                }}
                className={klassen(
                  'reiter relative inline-flex min-h-14 shrink-0 druck cursor-pointer snap-start items-center font-display text-24 leading-tight whitespace-nowrap -outline-offset-2 transition-colors duration-(--dauer-rueckmeldung) md:min-h-16 lg:text-30',
                  on ? 'font-bold text-tinte' : 'font-medium text-tinte-2 hover:text-tinte',
                )}
              >
                <ReiterWort>{labels[s]}</ReiterWort>
              </button>
            );
          })}
          <span aria-hidden className="reiter-strich" />
          <span aria-hidden className="reiter-stern" />
        </div>
      </div>
      {REIHENFOLGE.map((s) => (
        <div
          key={s}
          role="tabpanel"
          id={`gz-panel-${s}`}
          aria-labelledby={`gz-tab-${s}`}
          hidden={s !== sichtbar}
          className={s === sichtbar && seite ? 'reiterfeld' : undefined}
          style={{ '--seite': seite || 1 } as CSSProperties}
        >
          {panels[s]}
        </div>
      ))}
    </div>
  );
}
