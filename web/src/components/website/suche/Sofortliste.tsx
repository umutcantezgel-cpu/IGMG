'use client';
'use no memo';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { SofortEintrag } from '@/lib/suche/sofort';
import type { Sofortzeilen } from './Sofortzeilen';

/** Zeilen, Verzeichnis und Bewegung: Jede Seite trägt das Suchfenster, die wenigsten Besuche öffnen es */
const hole = () => import('./Sofortzeilen');

/** Sichtbare Verweise der Liste, in ihrer Reihenfolge */
const ziele = (flaeche: HTMLElement | null) =>
  [...(flaeche?.querySelectorAll<HTMLElement>('a[href]') ?? [])].filter((a) => a.getClientRects().length);

/**
 * Vorschläge zum Suchfeld `feld` (Sofortsuche, ADR 0055): Beim Tippen gleiten die Zeilen an ihren Platz, statt neu zu erscheinen.
 * Pfeil ab geht vom Feld in die Liste, Pfeil auf zurück; Eingabe im Feld sucht wie bisher im ganzen Text. Ohne JavaScript und
 * ohne Verzeichnis steht nur `children` da; auch ohne Vorschlag bleiben diese Wege stehen, nie eine leere Fläche. Das Formular des Felds heißt `<feld>-formular`. `fenster`: Kennung des Suchfensters im Kopf (Strg oder ⌘ K öffnet es).
 */
export function Sofortliste({
  feld,
  fenster,
  quelle,
  texte,
  children,
}: {
  feld: string;
  fenster?: string;
  quelle: string;
  /** `alle`: Beschriftung des Knopfs zu den Treffern im ganzen Text; ohne ihn (Suchseite) steht dort schon einer */
  texte: { liste: string; anzahl: string; keine: string; alle?: string };
  children?: ReactNode;
}) {
  const flaeche = useRef<HTMLDivElement>(null);
  const [{ begriff, treffer, Zeilen }, setStand] = useState<{
    begriff: string;
    treffer: SofortEintrag[];
    Zeilen: typeof Sofortzeilen | null;
  }>({ begriff: '', treffer: [], Zeilen: null });

  const zeige = useCallback(
    async (wert: string) => {
      const teil = await hole().catch(() => null);
      const treffer = await teil?.treffer(quelle, wert).catch(() => null);
      const eingabe = document.getElementById(feld);
      // Schon weitergetippt: Nur der letzte Stand zählt
      if (!teil || !treffer || !(eingabe instanceof HTMLInputElement) || eingabe.value !== wert) return;
      teil.gleite(flaeche.current, () => flushSync(() => setStand({ begriff: wert.trim(), treffer, Zeilen: teil.Sofortzeilen })));
    },
    [feld, quelle],
  );

  useEffect(() => {
    const eingabe = document.getElementById(feld);
    if (!(eingabe instanceof HTMLInputElement)) return;
    const tippen = () => void zeige(eingabe.value);
    const vorladen = () =>
      void hole()
        .then((teil) => teil.lade(quelle))
        .catch(() => {});
    const taste = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'ArrowDown') return;
      const erste = ziele(flaeche.current)[0];
      if (!erste) return;
      e.preventDefault();
      erste.focus();
    };
    eingabe.addEventListener('input', tippen);
    eingabe.addEventListener('focus', vorladen);
    eingabe.addEventListener('keydown', taste);
    return () => {
      eingabe.removeEventListener('input', tippen);
      eingabe.removeEventListener('focus', vorladen);
      eingabe.removeEventListener('keydown', taste);
    };
  }, [feld, quelle, zeige]);

  useEffect(() => {
    const f = fenster ? document.getElementById(fenster) : null;
    if (!f) return;
    // React setzt `autofocus` nur beim ersten Laden vom Server; das Fenster holt sich damit beim Öffnen den Fokus ins Feld
    const eingabe = document.getElementById(feld);
    eingabe?.setAttribute('autofocus', '');
    // War die Lupe schneller als das Skript, steht das Fenster schon offen: Der Fokus kommt nach
    if (f.matches(':popover-open') && !f.contains(document.activeElement)) eingabe?.focus({ preventScroll: true });
    const kuerzel = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      f.togglePopover();
    };
    window.addEventListener('keydown', kuerzel);
    return () => window.removeEventListener('keydown', kuerzel);
  }, [feld, fenster]);

  const blaettern = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const liste = ziele(flaeche.current);
    const stelle = liste.indexOf(document.activeElement as HTMLElement);
    if (stelle < 0) return;
    e.preventDefault();
    const naechstes = e.key === 'ArrowDown' ? liste[stelle + 1] : (liste[stelle - 1] ?? document.getElementById(feld));
    naechstes?.focus();
  };
  const schliessen = () => {
    if (fenster) document.getElementById(fenster)?.hidePopover();
  };
  const sucht = begriff.length > 0;

  return (
    <div ref={flaeche} onKeyDown={blaettern} className="sofort">
      <p role="status" className="sr-only">
        {sucht ? texte.anzahl.replace('{n}', String(treffer.length)) : ''}
      </p>
      {Zeilen ? <Zeilen begriff={begriff} treffer={treffer} texte={texte} schliessen={schliessen} /> : null}
      <div hidden={treffer.length > 0} onClick={(e) => e.target instanceof Element && e.target.closest('a') && schliessen()}>
        {children}
      </div>
      {texte.alle && begriff.length > 1 ? (
        <button
          type="submit"
          form={`${feld}-formular`}
          data-gleitet="alle"
          className="mt-4 inline-flex min-h-12 druck cursor-pointer items-center gap-3 rounded-pill border-2 border-weiss/60 px-6 text-18 font-bold text-weiss outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-zypresse"
        >
          {texte.alle.replace('{begriff}', begriff)}
        </button>
      ) : null}
    </div>
  );
}
