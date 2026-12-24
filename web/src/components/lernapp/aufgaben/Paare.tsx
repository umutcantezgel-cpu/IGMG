'use client';

import { type CSSProperties, type KeyboardEvent, useId, useMemo, useState } from 'react';
import { allesGefunden, PAARE_START, type PaareZustand, rechteReihenfolge, waehlePaar } from '@/lib/lernapp/aufgaben/paare';
import { formatiere } from '@/lib/lernapp/format';
import { InhaltText, isoliert } from '../InhaltText';
import { naechsterIndex } from '../tastatur';
import type { AufgabenProps } from '../typen';
import { wortmass } from './optionsstil';

/** Bewertung dieses Typs (lädt mit der Komponente, `lader.ts`). */
export { bewertePaare as bewerte } from '@/lib/lernapp/aufgaben/paare';

type Seite = 'links' | 'rechts';

/** Goldener Stern auf der Naht des gefundenen Paares; das Häkchen zeichnet sich (B-32 wie B-23, `linie-zeichnet`; reduziert sofort). */
function Naht() {
  return (
    <span aria-hidden className="paarnaht sternform">
      <svg viewBox="0 0 24 24">
        <path d="M6 12.5l4 4L18 8" fill="none" stroke="currentColor" strokeWidth="3" pathLength={1} className="linie-zeichnet" />
      </svg>
    </span>
  );
}

/**
 * Plätze der rechten Spalte: Ein gefundenes Gegenstück tauscht mit dem Eintrag, der neben seinem linken Teil steht. So bewegen
 * sich je Fund höchstens zwei Kacheln, die linke Spalte und alles andere bleibt liegen.
 */
function plaetze(rechts: readonly number[], gefunden: readonly number[]): number[] {
  const folge = [...rechts];
  for (const i of gefunden) {
    folge[folge.indexOf(i)] = folge[i] as number;
    folge[i] = i;
  }
  return folge;
}

/**
 * Übungstyp `paare` (PLAN §4): zwei Listen mit Schaltern (`aria-pressed`); erst einen Eintrag wählen (Tippen oder Enter),
 * dann sein Gegenstück. Kein Ziehen (WCAG 2.5.7). Gefundene Paare rücken in einer Zeile zu einer Fliese zusammen (`order`, die
 * Pfeiltasten folgen der sichtbaren Reihe) und tragen auf der Naht einen Stern mit Häkchen; sie bleiben fokussierbar (`aria-disabled`), damit der Fokus nicht verloren geht. Jede Wahl und jeder Versuch wird in der einen
 * Live-Region des Spielers gemeldet; sind alle Paare gefunden, prüft der Spieler sofort.
 */
export default function Paare({ aufgabe, texte, sprache, ziffern, gesperrt, gibAb, melde }: AufgabenProps<'paare'>) {
  const id = useId();
  const [z, setZ] = useState<PaareZustand>(PAARE_START);
  const rechts = useMemo(() => rechteReihenfolge(aufgabe), [aufgabe]);
  const links = useMemo(() => aufgabe.paare.map((_, i) => i), [aufgabe]);
  const folge = plaetze(rechts, z.gefunden);
  const vorher = plaetze(rechts, z.gefunden.slice(0, -1));
  const t = texte.paare;
  const inhalt = (seite: Seite, i: number) => aufgabe.paare[i]?.[seite] ?? { text: '', sprache: 'de' as const };
  const f = (vorlage: string, werte: Record<string, string>) => formatiere(vorlage, werte, sprache, ziffern);

  function waehle(seite: Seite, i: number) {
    if (gesperrt) return;
    const neu = waehlePaar(z, seite, i);
    if (neu === z) return;
    setZ(neu);
    if (neu.versuche.length > z.versuche.length) {
      const [l, r] = neu.versuche.at(-1) as readonly [number, number];
      const werte = { links: isoliert(inhalt('links', l).text), rechts: isoliert(inhalt('rechts', r).text) };
      if (neu.fehler) melde(f(t.keinPaar, werte));
      else if (allesGefunden(neu, aufgabe.paare.length)) gibAb({ typ: 'paare', versuche: neu.versuche });
      else melde(f(t.gefunden, werte));
    } else if (neu.gewaehlt) {
      melde(f(t.gewaehlt, { text: isoliert(inhalt(neu.gewaehlt.seite, neu.gewaehlt.index).text) }));
    } else melde('');
  }

  function taste(e: KeyboardEvent<HTMLButtonElement>, liste: number[], reihe: number[], pos: number) {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    const n = naechsterIndex(pos, e.key, reihe.length);
    if (n === null) return;
    e.preventDefault();
    const ziel = e.currentTarget.closest('ul')?.querySelectorAll('button')[liste.indexOf(reihe[n] as number)];
    ziel?.focus();
  }

  /** `liste`: Folge im Dokument (fest, damit der Fokus bleibt), `reihe`: Folge auf der Tafel */
  function spalte(seite: Seite, liste: number[], reihe: number[], davor: number[]) {
    return (
      <ul aria-labelledby={`${id}-${seite}`} aria-describedby={`${id}-tasten`} className="paarreihe">
        {liste.map((i) => {
          const pos = reihe.indexOf(i);
          const weg = davor.indexOf(i) - pos;
          const gefunden = z.gefunden.includes(i);
          const gewaehlt = z.gewaehlt?.seite === seite && z.gewaehlt.index === i;
          const fehler = z.fehler !== null && z.fehler[seite === 'links' ? 0 : 1] === i;
          const zustand = gefunden
            ? `paarfliese paarfliese-${seite}`
            : fehler
              ? 'platte-daneben border-fehler bg-fehler-toenung text-fehler'
              : gewaehlt
                ? 'platte-gewaehlt border-gold bg-gold text-tinte'
                : 'platte-offen border-zypresse bg-zypresse text-weiss';
          const partner = gefunden ? inhalt(seite === 'links' ? 'rechts' : 'links', i).text : '';
          return (
            <li
              key={i}
              className={weg ? (z.gefunden.length % 2 ? 'paar-rueckt' : 'paar-rueckt-gerade') : undefined}
              style={{ order: pos, '--weg': weg } as CSSProperties}
            >
              <button
                type="button"
                aria-pressed={gewaehlt}
                aria-disabled={gefunden || gesperrt}
                onClick={() => waehle(seite, i)}
                onKeyDown={(e) => taste(e, liste, reihe, pos)}
                className={`paarkachel border-2 transition-colors duration-(--dauer-rueckmeldung) ${zustand}`}
              >
                <InhaltText inhalt={inhalt(seite, i)} />
                {gefunden ? (
                  <>
                    {seite === 'links' ? <Naht /> : null}
                    <span className="sr-only">
                      {f(
                        t.gefunden,
                        seite === 'links'
                          ? { links: inhalt('links', i).text, rechts: partner }
                          : { links: partner, rechts: inhalt('rechts', i).text },
                      )}
                    </span>
                  </>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <p id={`${id}-tasten`} className="sr-only">
        {t.tasten}
      </p>
      <div
        className="paartafel"
        style={
          {
            '--zahl': links.length,
            ...wortmass(...links.flatMap((i) => [inhalt('links', i).text, inhalt('rechts', i).text])),
          } as CSSProperties
        }
      >
        <div className="paarspalte">
          <h3 id={`${id}-links`} className="text-16 font-bold text-tinte-2">
            {t.links}
          </h3>
          {spalte('links', links, links, links)}
        </div>
        <div className="paarspalte">
          <h3 id={`${id}-rechts`} className="text-16 font-bold text-tinte-2">
            {t.rechts}
          </h3>
          {spalte('rechts', rechts, folge, vorher)}
        </div>
      </div>
    </div>
  );
}
