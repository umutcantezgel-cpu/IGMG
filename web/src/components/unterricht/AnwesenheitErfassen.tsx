'use client';

import { useState, type CSSProperties } from 'react';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import type { AnwesenheitsStatus } from '@/lib/lernen/termine';
import { klassen } from '@/lib/klassen';
import { speichereAnwesenheit } from '@/server/actions/unterricht';

export type AnwesenheitsTexte = {
  titel: string;
  status: Record<AnwesenheitsStatus, string>;
  fehlmeldung: string;
  speichern: string;
  gespeichert: string;
  fehler: string;
  alleAnwesend: string;
  zaehler: string;
};

type Zeile = { lernendeId: string; name: string; status: AnwesenheitsStatus; fehlmeldung: boolean };
const REIHE: AnwesenheitsStatus[] = ['anwesend', 'verspaetet', 'entschuldigt', 'fehlt'];
/**
 * Gewählter Status (Sichtabnahme A-1): immer gefüllt, je Status eine eigene Farbe, weiße Schrift mit mindestens 4,5:1
 * (Grün 5,5 · Blau 7,2 · Braun 6,7 · Rot 6,6) und Häkchen – nie nur über die Farbe erkennbar.
 */
const FARBE: Record<AnwesenheitsStatus, string> = {
  anwesend: 'border-gruen-950 bg-gruen-950 text-weiss',
  verspaetet: 'border-info bg-info text-weiss',
  entschuldigt: 'border-warnung bg-warnung text-weiss',
  fehlt: 'border-fehler bg-fehler text-weiss',
};
/** Nicht gewählt: Umriss mit Rand ≥ 3:1 (`rand` 3,65:1 auf Weiß). */
const UMRISS = 'border-rand bg-weiss text-tinte hover:border-gruen-700 hover:bg-gruen-50';

/**
 * Anwesenheit auf einem Bildschirm (B-23, Ziel 20 Sekunden): je Kind vier große Schalter, Fehlmeldungen der Eltern sind
 * vorbelegt. Ein Druck gibt sofort Rückmeldung (Häkchen zeichnet sich), gespeichert wird mit einem Knopf für alle.
 * Die Schalter stehen in einem festen Raster (A-2): Telefon 2 × 2, ab 640 px vier gleiche Spalten, ab 1280 px neben dem
 * Namen in fester Breite – so stehen sie in allen Zeilen spaltengleich, das Häkchen liegt innerhalb der Schalterbreite.
 */
export function AnwesenheitErfassen({ terminId, zeilen, texte }: { terminId: string; zeilen: Zeile[]; texte: AnwesenheitsTexte }) {
  const [stand, setStand] = useState<Record<string, AnwesenheitsStatus>>(() =>
    Object.fromEntries(zeilen.map((z) => [z.lernendeId, z.status])),
  );
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);
  const [sendet, setSendet] = useState(false);
  const anwesend = Object.values(stand).filter((s) => s === 'anwesend' || s === 'verspaetet').length;

  async function speichern() {
    if (sendet) return;
    setSendet(true);
    setMeldung(null);
    const r = await speichereAnwesenheit({
      terminId,
      eintraege: Object.entries(stand).map(([lernendeId, status]) => ({ lernendeId, status })),
    }).catch(() => null);
    setSendet(false);
    setMeldung(r?.ok ? { text: texte.gespeichert, fehler: false } : { text: texte.fehler, fehler: true });
  }

  return (
    <section aria-labelledby="anwesenheit-titel" className="flex flex-col gap-6">
      <div className="grid gap-1.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex flex-col justify-between gap-6 bg-gruen-950 p-5 text-weiss md:p-7">
          <h2 id="anwesenheit-titel" className="text-30 leading-tight font-bold text-weiss">
            {texte.titel}
          </h2>
          <p className="font-display text-24 font-bold tabular-nums" aria-live="polite">
            {texte.zaehler.replace('{anwesend}', String(anwesend)).replace('{gesamt}', String(zeilen.length))}
          </p>
        </div>
        {/* Ein Stern je Kind: Wer da ist, leuchtet gold */}
        <div aria-hidden className="flex flex-wrap content-center gap-3 bg-kobalt p-5 md:p-7">
          {zeilen.map((z) => {
            const s = stand[z.lernendeId];
            return (
              <span
                key={z.lernendeId}
                className={klassen(
                  'size-12 transition duration-(--dauer-wechsel) ease-eintritt sternform md:size-16',
                  s === 'anwesend' ? 'bg-gold' : s === 'verspaetet' ? 'bg-tuerkis-hell' : 'scale-50 bg-weiss/40',
                )}
              />
            );
          })}
        </div>
      </div>
      <button
        type="button"
        onClick={() =>
          setStand((s) => Object.fromEntries(Object.keys(s).map((id) => [id, s[id] === 'entschuldigt' ? 'entschuldigt' : 'anwesend'])))
        }
        className="min-h-12 druck cursor-pointer self-start rounded-pill border-2 border-tinte px-6 font-bold text-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss"
      >
        {texte.alleAnwesend}
      </button>
      <ul className="flex flex-col divide-y-2 divide-tinte border-y-2 border-tinte">
        {zeilen.map((z) => (
          <li key={z.lernendeId} className="flex flex-col gap-4 py-5 xl:flex-row xl:items-center xl:justify-between xl:gap-6">
            <span className="flex min-w-0 items-center gap-4">
              <Sternmarke name={z.name} />
              <span className="flex min-w-0 flex-col">
                <span className="text-24 leading-tight font-bold">{z.name}</span>
                {z.fehlmeldung ? <span className="text-16 text-tinte-2">{texte.fehlmeldung}</span> : null}
              </span>
            </span>
            <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:w-168 xl:shrink-0">
              <legend className="sr-only">{z.name}</legend>
              {REIHE.map((s) => {
                const an = stand[z.lernendeId] === s;
                return (
                  <label
                    key={s}
                    className={klassen(
                      'flex min-h-14 min-w-0 druck cursor-pointer items-center justify-center gap-1.5 rounded-pill border-2 px-2 font-bold whitespace-nowrap transition duration-(--dauer-rueckmeldung) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gruen-950',
                      an ? FARBE[s] : UMRISS,
                    )}
                  >
                    <input
                      type="radio"
                      name={`a-${z.lernendeId}`}
                      value={s}
                      checked={an}
                      onChange={() => setStand((alt) => ({ ...alt, [z.lernendeId]: s }))}
                      className="sr-only"
                    />
                    {an ? (
                      <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0">
                        <path
                          d="M5 12.5l4.5 4.5L19 7.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          pathLength={1}
                          className="linie-zeichnet"
                          style={{ '--dauer': 'var(--dauer-wechsel)' } as CSSProperties}
                        />
                      </svg>
                    ) : null}
                    {texte.status[s]}
                  </label>
                );
              })}
            </fieldset>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-4">
        {/* Gesperrt nur über aria-disabled (Z-07 F-2, WCAG 2.4.3): Ein `disabled` nähme dem gedrückten Knopf den Fokus, er
            fiele auf <body>. So bleibt der Fokus auf dem Knopf, und „Gespeichert.“ wird über role=status angesagt. */}
        <button
          type="button"
          onClick={() => void speichern()}
          aria-disabled={sendet || undefined}
          className="min-h-14 druck cursor-pointer rounded-pill bg-gruen-700 px-8 text-20 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 aria-disabled:cursor-wait aria-disabled:opacity-60"
        >
          {texte.speichern}
        </button>
        <p role="status" className={klassen('text-16 font-bold', meldung?.fehler ? 'text-fehler' : 'text-gruen-800')}>
          {meldung?.text}
        </p>
      </div>
    </section>
  );
}
