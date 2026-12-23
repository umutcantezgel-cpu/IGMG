'use client';

import '@/app/gestaltung/klassenbild.css';
import '@/app/gestaltung/klassentueren.css';
import { type CSSProperties, type ReactNode, type TouchEvent, useRef, useState } from 'react';
import { ALTER_BIS, ALTER_VON, KLASSENALTER, klasseFuerAlter } from '@/lib/lernen/klassenalter';
import type { Klasse } from '@/lib/lernen/schueler';

export type Klassentuer = {
  klasse: Klasse;
  /** Name der Klasse für Hilfstechnik */
  name: string;
  /** Alter auf dem Sturz, z. B. „6–9 Jahre“ */
  schild: string;
  /** Schild beim kleinsten Alter des Reglers: Mit vier Jahren steht dort „ab 4½ Jahren“ */
  schildAnfang?: string;
  /** vom Server: was in der Tür steht, und ihre zwei Flügel */
  raum: ReactNode;
  fluegel: ReactNode;
};

const ALTER = Array.from({ length: ALTER_BIS - ALTER_VON + 1 }, (_, i) => ALTER_VON + i);
/** Damit steht die mittlere Tür offen und links und rechts wartet je eine */
const ANFANG = 8;

/**
 * Altersregler und Klassentüren (Welle 20, A1): Der Stern läuft über einen Zollstock mit drei Gliedern, eines je Klasse. Die Tür zur
 * gewählten Zahl geht auf, am Telefon schiebt sich der Flur dabei so, dass sie vorn steht. Bewegt wird alles in
 * `gestaltung/klassentueren.css` aus `--alter`, `data-offen` und `data-auf`. Geschlossene Türen öffnet auch ein Tipp auf die Tür,
 * am Telefon ein Wischen. Ohne JavaScript stehen alle drei offen untereinander und der Regler fehlt.
 */
export function Altersregler({
  frage,
  text,
  jahre,
  wert,
  tueren,
}: {
  frage: string;
  text: string;
  /** „Jahre“ hinter der großen Zahl */
  jahre: string;
  /** Vorlage für Hilfstechnik mit {alter}, {klasse} und {schild} */
  wert: string;
  tueren: Klassentuer[];
}) {
  const [alter, setAlter] = useState(ANFANG);
  const start = useRef<{ x: number; y: number } | null>(null);
  const klasse = klasseFuerAlter(alter);
  const offen = tueren.findIndex((t) => t.klasse === klasse);
  const tuer = tueren[offen]!;
  const schild = (t: Klassentuer) => (alter === ALTER_VON && t.schildAnfang) || t.schild;
  /** Zur Klasse gehen: das nächste Alter, das dort hingehört */
  const oeffne = (k: Klasse) => setAlter(Math.min(KLASSENALTER[k][1], Math.max(KLASSENALTER[k][0], alter)));
  const wische = (e: TouchEvent) => {
    const von = start.current;
    const bis = e.changedTouches[0];
    start.current = null;
    if (!von || !bis) return;
    const weg = bis.clientX - von.x;
    if (Math.abs(weg) < 48 || Math.abs(weg) < 1.5 * Math.abs(bis.clientY - von.y)) return;
    const ziel = tueren[offen - Math.sign(weg)];
    if (ziel) oeffne(ziel.klasse);
  };
  return (
    <div style={{ '--alter': alter } as CSSProperties}>
      <div className="klassenflur-kopf">
        <div className="min-w-0">
          <h2 id="kinderalter" className="text-[1.75rem] leading-[1.1] font-bold hyphens-auto md:text-display-1 md:text-balance">
            {frage}
          </h2>
          <p className="altersstab-text max-w-text pt-3 text-20 text-balance max-md:sr-only">{text}</p>
        </div>
        <p aria-hidden className="alterszahl">
          <span className="alterszahl-fenster">
            <span>
              {ALTER.map((a) => (
                <span key={a}>{a}</span>
              ))}
            </span>
          </span>
          <span className="text-18 leading-none font-bold md:text-30">{jahre}</span>
        </p>
      </div>
      <div className="altersstab">
        <div aria-hidden className="altersstab-glieder">
          {tueren.map((t, i) => (
            <span
              key={t.klasse}
              data-auf={i === offen ? '' : undefined}
              style={{ '--teile': KLASSENALTER[t.klasse][1] - KLASSENALTER[t.klasse][0] + 1 } as CSSProperties}
            >
              {ALTER.filter((a) => klasseFuerAlter(a) === t.klasse).map((a) => (
                <span key={a}>{a}</span>
              ))}
            </span>
          ))}
        </div>
        <input
          type="range"
          min={ALTER_VON}
          max={ALTER_BIS}
          value={alter}
          aria-labelledby="kinderalter"
          aria-valuetext={wert.replace('{alter}', String(alter)).replace('{klasse}', tuer.name).replace('{schild}', schild(tuer))}
          onChange={(e) => setAlter(Number(e.target.value))}
        />
        <span aria-hidden className="altersstab-ort">
          <span className="altersstab-stern">
            <span className="sternform" />
            <span>{alter}</span>
          </span>
        </span>
      </div>
      <div
        data-offen={offen}
        className="klassenflur-gang"
        onTouchStart={(e) => {
          const t = e.touches[0];
          start.current = t ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={wische}
      >
        {tueren.map((t, i) => (
          <div key={t.klasse} data-klasse={t.klasse} data-auf={i === offen ? '' : undefined} className="klassentuer">
            <span aria-hidden className="klassentuer-hof" />
            <h3 className="klassentuer-schild">
              <button
                type="button"
                aria-expanded={i === offen}
                aria-disabled={i === offen}
                aria-controls={`klasse-${t.klasse}`}
                onClick={() => oeffne(t.klasse)}
              >
                <span className="sr-only">{t.name}: </span>
                <span data-anfang={schild(t) === t.schild ? undefined : ''}>{schild(t)}</span>
              </button>
            </h3>
            <div className="klassentuer-oeffnung">
              <div id={`klasse-${t.klasse}`} data-taglicht="" className="klassentuer-raum">
                {t.raum}
              </div>
              {t.fluegel}
            </div>
            <svg aria-hidden="true" viewBox="0 0 100 10" preserveAspectRatio="none" className="klassentuer-schein">
              <path d="M7 0H93L108 10H-8Z" />
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
}
