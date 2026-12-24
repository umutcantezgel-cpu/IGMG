'use client';

import '@/app/gestaltung/hifzband.css';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { ruhig } from '@/lib/gestaltung/takt';
import { fuelle } from '@/lib/lernen/ansicht';
import { istEingetragen, type Versspanne } from '@/lib/lernen/hifz';

export type Kante = 'von' | 'bis';

/**
 * Das Band der Verse, von rechts nach links wie der Text: je Vers ein Stern, golden heißt eingetragen. Zwei Buchstützen halten das Stück
 * von heute. Gezogen werden zwei gewöhnliche Regler übereinander, zu greifen ist jeweils nur der Knopf; daneben rollt das Band unter dem
 * Daumen. Die Stützen stehen außen am Stück und liegen deshalb nie aufeinander. Ein Tipp auf einen Vers davor zieht die erste Stütze hin, jeder andere die zweite.
 */
export function HifzVerse({
  schluessel,
  verse,
  stuecke,
  stueck,
  texte,
  onKante,
  onVers,
}: {
  /** Kind und Sure: Ändert sich das, rollt das Band zum neuen Stück */
  schluessel: string;
  verse: number;
  stuecke: readonly Versspanne[];
  stueck: Versspanne | null;
  texte: { griffe: Record<Kante, string>; vers: string };
  onKante: (kante: Kante, vers: number) => void;
  onVers: (vers: number) => void;
}) {
  const rolle = useRef<HTMLDivElement>(null);
  const zuletzt = useRef<{ schluessel?: string; von?: number; bis?: number }>({});
  const [zieht, setZieht] = useState(false);
  const { von, bis } = stueck ?? {};

  // Was gerade gesetzt wird, bleibt im Bild; ein neues Stück kommt in die Mitte
  useEffect(() => {
    const r = rolle.current;
    const alt = zuletzt.current;
    zuletzt.current = { schluessel, von, bis };
    if (!r || r.scrollWidth <= r.clientWidth) return;
    if (alt.schluessel === schluessel && alt.von === von && alt.bis === bis) return;
    const reihe = r.querySelectorAll('li');
    const erster = reihe[(von ?? 1) - 1]?.getBoundingClientRect();
    const letzter = reihe[(bis ?? von ?? 1) - 1]?.getBoundingClientRect();
    if (!erster || !letzter) return;
    const fenster = r.getBoundingClientRect();
    const stuetze = 56;
    const [links, rechts] = [letzter.left - stuetze, erster.right + stuetze];
    let weg = 0;
    if (alt.schluessel !== schluessel || alt.von === undefined) {
      weg = rechts - links <= fenster.width ? (links + rechts) / 2 - (fenster.left + fenster.width / 2) : rechts - fenster.right;
    } else {
      const [l, re] = alt.von !== von ? [erster.right - 8, rechts] : [links, letzter.left + 8];
      if (l < fenster.left) weg = l - fenster.left;
      else if (re > fenster.right) weg = re - fenster.right;
    }
    if (Math.abs(weg) > 1) r.scrollBy({ left: weg, behavior: alt.schluessel === undefined || zieht || ruhig() ? 'instant' : 'smooth' });
  }, [schluessel, von, bis, zieht]);

  const laenge = von && bis ? bis - von + 1 : 1;
  return (
    <div className="hifz-band">
      <div ref={rolle} dir="rtl" className="hifz-rolle">
        <div
          className="hifz-bahn"
          data-zieht={zieht || undefined}
          style={
            { '--n': verse, '--von': von ?? 1, '--bis': bis ?? 1, '--takt': `${Math.min(70, Math.round(900 / laenge))}ms` } as CSSProperties
          }
        >
          {/* Nur ein kürzerer Weg für Finger und Maus: Tasten und Vorlesehilfen nehmen die Regler und die Felder */}
          <ol
            aria-hidden
            onClick={(e) => {
              const nr = Number((e.target as HTMLElement).closest('li')?.dataset.vers);
              if (nr) onVers(nr);
            }}
          >
            {Array.from({ length: verse }, (_, i) => {
              const nr = i + 1;
              const seite = !von || !bis ? undefined : nr < von ? 'davor' : nr > bis ? 'danach' : 'stueck';
              return (
                <li
                  key={nr}
                  data-vers={nr}
                  data-seite={seite}
                  data-zehn={nr % 10 ? undefined : ''}
                  style={seite === 'stueck' ? ({ '--i': nr - von! } as CSSProperties) : undefined}
                >
                  <span data-voll={istEingetragen(stuecke, nr) ? '' : undefined} className="hifz-stern" />
                  {nr}
                </li>
              );
            })}
          </ol>
          {stueck
            ? (['von', 'bis'] as const).map((kante) => (
                <span key={kante} data-kante={kante} className="hifz-griff">
                  <input
                    type="range"
                    dir="rtl"
                    min={1}
                    max={verse}
                    value={stueck[kante]}
                    aria-label={texte.griffe[kante]}
                    aria-valuetext={fuelle(texte.vers, { nr: stueck[kante] })}
                    onChange={(e) => onKante(kante, Number(e.target.value))}
                    onPointerDown={() => setZieht(true)}
                    onPointerUp={() => setZieht(false)}
                    onPointerCancel={() => setZieht(false)}
                  />
                  <span aria-hidden>{stueck[kante]}</span>
                </span>
              ))
            : null}
        </div>
      </div>
    </div>
  );
}
