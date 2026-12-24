'use client';

import '@/app/gestaltung/register.css';
import { type CSSProperties, type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { ReiterWort } from '@/components/website/ReiterWort';
import { ladeBewegung, merkeFeld } from '@/lib/gestaltung/spaeter';
import { klassen } from '@/lib/klassen';

/** Reiter mit fertig gerendertem Inhalt (serverseitig, damit alle Felder schon im HTML stehen). */
export type Reiter = { schluessel: string; label: string; inhalt: ReactNode };

/**
 * Anker der Adresse ohne „#“ (Reiter per Link wählbar, z. B. /igmg#geschichte). Der Router meldet einen neuen Anker auf derselben
 * Seite nicht als `hashchange` (Treffer im Suchfenster) und setzt ihn mitten im Einbau: gemeldet wird deshalb gleich danach.
 */
function abonniereAnker(melden: () => void) {
  const gleichDanach = () => queueMicrotask(melden);
  window.addEventListener('hashchange', melden);
  window.navigation?.addEventListener('currententrychange', gleichDanach);
  return () => {
    window.removeEventListener('hashchange', melden);
    window.navigation?.removeEventListener('currententrychange', gleichDanach);
  };
}
const liesAnker = () => window.location.hash.slice(1);
/** Auf dem Server und beim Hydrieren gibt es keinen Anker: das HTML zeigt immer den Standardreiter. */
const keinAnker = () => '';

/** Der gewählte Reiter ganz in den Blick. Nur die Leiste rollt, auch wenn ein Anker die Auswahl trifft; die Seite bleibt stehen. */
function holeInBlick(knopf: HTMLElement | null) {
  const leiste = knopf?.parentElement;
  if (!knopf || !leiste) return;
  const rand = 16;
  const links = knopf.offsetLeft - rand;
  const rechts = knopf.offsetLeft + knopf.offsetWidth + rand - leiste.clientWidth;
  if (leiste.scrollLeft > links) leiste.scrollTo({ left: links });
  else if (leiste.scrollLeft < rechts) leiste.scrollTo({ left: rechts });
}

/**
 * Themen-Reiter der IGMG-Seite (design/IGMGInfo.dc.html, Blatt S12): Tab-Leiste nach WAI-ARIA mit role=tablist,
 * tab und tabpanel, aria-selected und aria-controls; Pfeiltasten sowie Pos1 und Ende verschieben den Fokus und
 * wählen den Reiter aus (automatische Aktivierung). Inaktive Felder tragen nur das hidden-Attribut.
 * Abweichung von Blatt INTERAKTIONEN 1 (Plan Marktstart P1, docs/ABWEICHUNGEN.md): Jeder Reiter ist per Anker
 * verlinkbar (#ueberblick, #bedeutung, …), ebenso eine Zeile darin (#struktur-ukba, Treffer der Suche). Ein neuer gültiger
 * Anker in der Adresse (beim Laden, Link auf der Seite) wählt den Reiter; fremde Anker wie der Sprunglink #inhalt lassen die
 * Auswahl stehen. Ein Wechsel ersetzt den Anker per `history.replaceState` (kein neuer Verlaufseintrag, kein Sprung). Die
 * Client-Insel bekommt nur Texte und Inhalte als
 * Props (K-12). Darstellung: die Themen als große Wörter auf einer Linie, Strich und Stern gleiten zum gewählten (`reiter-…` in
 * register.css, wie bei den Gebetszeiten); die Felder laufen über die ganze Breite und setzen ihren Satzspiegel selbst. Das neue
 * Feld kommt nach einem Wechsel aus der Richtung seines Reiters (B-04).
 */
export function IGMGTabs({ reiter, standard, beschriftung }: { reiter: Reiter[]; standard: string; beschriftung: string }) {
  const anker = useSyncExternalStore(abonniereAnker, liesAnker, keinAnker);
  const [gewaehlt, setGewaehlt] = useState(standard);
  // Angezeigt wird nur die Auswahl. Ändert sich der Anker, übernimmt sie ihn, wenn er einen Reiter nennt (Zustand beim
  // Rendern angepasst); Anfangswert „“, damit auch ein schon beim ersten Rendern vorhandener Anker zählt
  const [letzterAnker, setLetzterAnker] = useState('');
  if (anker !== letzterAnker) {
    setLetzterAnker(anker);
    const nennt = reiter.find((r) => anker === r.schluessel || anker.startsWith(`${r.schluessel}-`));
    if (nennt) setGewaehlt(nennt.schluessel);
  }
  const aktiv = gewaehlt;
  /** Seite, von der das neue Feld kommt (1 rechts, -1 links); 0 beim ersten Laden: Dann steht es sofort da. */
  const [seite, setSeite] = useState(0);
  const id = useId();
  const knoepfe = useRef<(HTMLButtonElement | null)[]>([]);
  const huelle = useRef<HTMLDivElement>(null);
  useEffect(ladeBewegung, []);

  useEffect(() => holeInBlick(knoepfe.current[reiter.findIndex((r) => r.schluessel === aktiv)]), [aktiv, reiter]);

  // Zeigt der Anker auf eine Zeile im Reiter, holt die Seite sie heran, sobald das Feld sichtbar ist
  useEffect(() => {
    if (anker.startsWith(`${aktiv}-`)) document.getElementById(anker)?.scrollIntoView({ block: 'center' });
  }, [anker, aktiv]);

  function zeige(ziel: string) {
    if (ziel === aktiv) return;
    const lage = (s: string) => reiter.findIndex((r) => r.schluessel === s);
    const ruecke = merkeFeld(huelle.current);
    flushSync(() => {
      setSeite(lage(ziel) > lage(aktiv) ? 1 : -1);
      setGewaehlt(ziel);
    });
    ruecke?.();
    // Next.js übernimmt replaceState in seinen Router (node_modules/next/dist/docs, „Native History API“)
    window.history.replaceState(window.history.state, '', `#${ziel}`);
  }

  function tastenDruck(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const letzte = reiter.length - 1;
    let ziel: number;
    switch (e.key) {
      case 'ArrowRight':
        ziel = index >= letzte ? 0 : index + 1;
        break;
      case 'ArrowLeft':
        ziel = index <= 0 ? letzte : index - 1;
        break;
      case 'Home':
        ziel = 0;
        break;
      case 'End':
        ziel = letzte;
        break;
      default:
        return;
    }
    e.preventDefault();
    const neu = reiter[ziel];
    if (!neu) return;
    zeige(neu.schluessel);
    knoepfe.current[ziel]?.focus();
  }

  return (
    <div ref={huelle} className="flex flex-col overflow-x-clip">
      {/* Am Telefon bleibt die Leiste oben stehen; die Linie liegt außen, damit sie beim Wischen stillhält */}
      <div className="relative mx-auto w-full max-w-(--container-inhalt) max-md:sticky max-md:top-0 max-md:z-10 max-md:bg-papier md:px-8 md:pt-8">
        <span aria-hidden className="absolute inset-x-4 bottom-3 h-0.5 bg-tinte md:inset-x-8" />
        <div
          role="tablist"
          aria-label={beschriftung}
          className="relative flex snap-x snap-proximity scroll-px-4 scrollbar-none gap-x-7 overflow-x-auto overscroll-x-contain px-4 pt-1 pb-3 motion-safe:scroll-smooth md:-mx-1 md:gap-x-10 md:px-1"
        >
          {reiter.map((r, i) => {
            const ist = r.schluessel === aktiv;
            return (
              <button
                key={r.schluessel}
                ref={(el) => {
                  knoepfe.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${id}-reiter-${r.schluessel}`}
                aria-selected={ist}
                aria-controls={`${id}-feld-${r.schluessel}`}
                tabIndex={ist ? 0 : -1}
                onClick={() => zeige(r.schluessel)}
                onKeyDown={(e) => tastenDruck(e, i)}
                className={klassen(
                  'reiter relative inline-flex min-h-14 shrink-0 druck cursor-pointer snap-start items-center font-display text-24 leading-tight whitespace-nowrap -outline-offset-2 transition-colors duration-(--dauer-rueckmeldung) md:min-h-18 md:text-36',
                  ist ? 'font-bold text-tinte' : 'font-medium text-tinte-2 hover:text-tinte',
                )}
              >
                <ReiterWort>{r.label}</ReiterWort>
              </button>
            );
          })}
          <span aria-hidden className="reiter-strich" />
          <span aria-hidden className="reiter-stern" />
        </div>
      </div>
      {reiter.map((r) => (
        <div
          key={r.schluessel}
          id={`${id}-feld-${r.schluessel}`}
          role="tabpanel"
          aria-labelledby={`${id}-reiter-${r.schluessel}`}
          hidden={r.schluessel !== aktiv}
          className={r.schluessel === aktiv && seite ? 'reiterfeld' : undefined}
          style={{ '--seite': seite || 1 } as CSSProperties}
        >
          {r.inhalt}
        </div>
      ))}
    </div>
  );
}
