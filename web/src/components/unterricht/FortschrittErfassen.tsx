'use client';

import { ChevronRight, Undo2 } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { fuelle, naechsterFortschritt, type FortschrittStatus } from '@/lib/lernen/ansicht';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import { klassen } from '@/lib/klassen';
import { speichereFortschritt } from '@/server/actions/unterricht';

type Stand = FortschrittStatus | null;
export type FortschrittTexte = {
  lernende: string;
  /** „Stufe {nr}“ */
  stufe: string;
  status: Record<'offen' | FortschrittStatus, string>;
  /** „{name}, {stufe}: {status}. Weiter zu: {naechster}“ */
  zelleAria: string;
  /** „{name}, {stufe}: {status}. Gespeichert.“ */
  gespeichert: string;
  rueckgaengig: string;
  fehler: string;
  legende: string;
};

const ANTEIL: Record<'offen' | FortschrittStatus, number> = { offen: 0, begonnen: 1 / 3, sicher: 2 / 3, abgeschlossen: 1 };

/** Ecken des Achtsterns (Anteile wie `sternform`) auf 24 × 24 */
const STERN = 'M12 0L15.51 3.51H20.49V8.49L24 12L20.49 15.51V20.49H15.51L12 24L8.49 20.49H3.51V15.51L0 12L3.51 8.49V3.51H8.49Z';

/** Fliese je Stand: Grund, Füllung des Sterns, Umriss */
const FLIESE: Record<'offen' | FortschrittStatus, { grund: string; fuellung: string; umriss: string }> = {
  offen: { grund: 'bg-weiss', fuellung: 'fill-minze', umriss: 'stroke-rand' },
  begonnen: { grund: 'bg-gruen-100', fuellung: 'fill-gruen-700', umriss: 'stroke-gruen-700' },
  sicher: { grund: 'bg-minze', fuellung: 'fill-zypresse', umriss: 'stroke-zypresse' },
  abgeschlossen: { grund: 'bg-zypresse', fuellung: 'fill-gold', umriss: 'stroke-gold' },
};

const LAUF = 'transition-[clip-path,fill,opacity,scale] duration-(--dauer-wechsel) ease-(--ease-eintritt)';

/**
 * Füllstand als Achtstern (nicht nur Farbe, WCAG 1.4.1): leer, ein Drittel, zwei Drittel, voll mit Häkchen. Der Stern füllt sich von
 * unten; Füllung und Häkchen sind deshalb immer da.
 */
function Fuellstern({ status }: { status: 'offen' | FortschrittStatus }) {
  const a = ANTEIL[status];
  const f = FLIESE[status];
  return (
    <svg aria-hidden viewBox="-1 -1 26 26" className="size-8 shrink-0">
      <path d={STERN} className={klassen(LAUF, f.fuellung)} style={{ clipPath: `inset(${((1 - a) * 100).toFixed(0)}% 0 0 0)` }} />
      <path d={STERN} fill="none" strokeWidth="1.5" className={f.umriss} strokeDasharray={a ? undefined : '2 2'} />
      <path
        d="M7.5 12.5l3.2 3.2L17 9"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={klassen(LAUF, 'origin-center stroke-tinte', a < 1 && 'scale-0 opacity-0')}
      />
    </svg>
  );
}

/**
 * Fortschritt je Stufe (AUFTRAG 3.5): Raster Lernende × Stufen einer Kursart. Ein Druck schaltet die Zelle weiter (offen →
 * begonnen → sicher → abgeschlossen → offen) und speichert sofort; scheitert das Speichern, springt sie zurück. War es ein Tipp
 * zu viel, nimmt „Rückgängig“ ihn zurück. Am Telefon steht der Name über seinen Stufen, damit alle zu sehen sind; darüber bleibt die
 * erste Spalte beim waagerechten Blättern stehen. Jede Zelle ist eine Fliese: Mit der Gruppe wächst ein Mosaik.
 */
export function FortschrittErfassen({
  gruppeId,
  stufen,
  lernende,
  texte,
}: {
  gruppeId: string;
  stufen: { id: string; nr: number; titel: string }[];
  lernende: { id: string; name: string; stand: Record<string, Stand> }[];
  texte: FortschrittTexte;
}) {
  const [stand, setStand] = useState<Record<string, Stand>>(() =>
    Object.fromEntries(lernende.flatMap((l) => stufen.map((s) => [`${l.id}|${s.id}`, l.stand[s.id] ?? null]))),
  );
  const [meldung, setMeldung] = useState<{ text: string; zurueck?: () => void } | null>(null);
  const name = (s: Stand) => texte.status[s ?? 'offen'];

  async function setze(l: { id: string; name: string }, s: { id: string; nr: number }, vorher: Stand, neu: Stand, zuruecknehmbar: boolean) {
    const schluessel = `${l.id}|${s.id}`;
    setStand((alt) => ({ ...alt, [schluessel]: neu }));
    const r = await speichereFortschritt({ gruppeId, lernendeId: l.id, stufeId: s.id, status: neu }).catch(() => null);
    if (r?.ok && r.wert) {
      setMeldung({
        text: fuelle(texte.gespeichert, { name: l.name, stufe: fuelle(texte.stufe, { nr: s.nr }), status: name(neu) }),
        zurueck: zuruecknehmbar ? () => void setze(l, s, neu, vorher, false) : undefined,
      });
    } else {
      setStand((alt) => ({ ...alt, [schluessel]: vorher }));
      setMeldung({ text: texte.fehler });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Die Reihe der Stände ist zugleich die Anleitung: So schaltet ein Tipp weiter */}
      <ol aria-label={texte.legende} className="grid grid-cols-[1fr_1.2fr_1fr_1.7fr] gap-x-3 sm:flex sm:gap-x-9">
        {(['offen', 'begonnen', 'sicher', 'abgeschlossen'] as const).map((s, i) => (
          <li key={s} className="relative flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
            {i ? <ChevronRight aria-hidden className="absolute top-3.5 -left-4 size-5 text-gruen-800 sm:-left-7" /> : null}
            <span className={klassen('grid h-12 place-items-center sm:w-12', FLIESE[s].grund)}>
              <Fuellstern status={s} />
            </span>
            <span className="text-16 leading-tight font-bold hyphens-auto max-sm:text-center max-sm:text-[min(1em,4vw)]">
              {texte.status[s]}
            </span>
          </li>
        ))}
      </ol>
      <div className="relative border-y-2 border-tinte py-1.5 md:overflow-x-auto">
        {/* Als Block verliert eine Tabelle ihre Rollen, deshalb stehen sie hier */}
        <table role="table" className="w-full border-separate border-spacing-1 text-left max-md:block">
          <thead className="max-md:sr-only">
            <tr role="row">
              <th role="columnheader" scope="col" className="sticky left-0 z-1 bg-papier py-3 pr-4 text-16 font-bold">
                {texte.lernende}
              </th>
              {stufen.map((s) => (
                <th key={s.id} role="columnheader" scope="col" className="px-1 py-3 text-center text-16 font-bold whitespace-nowrap">
                  <abbr title={s.titel} className="no-underline">
                    {fuelle(texte.stufe, { nr: s.nr })}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="max-md:flex max-md:flex-col max-md:divide-y-2 max-md:divide-linie">
            {lernende.map((l) => (
              <tr
                key={l.id}
                role="row"
                className="max-md:grid max-md:grid-cols-[repeat(var(--stufen),minmax(0,1fr))] max-md:gap-0.5 max-md:pt-2 max-md:pb-3"
                style={{ '--stufen': Math.min(8, stufen.length) } as CSSProperties}
              >
                <th
                  role="rowheader"
                  scope="row"
                  className="left-0 z-1 bg-papier py-1 pr-4 text-18 font-bold whitespace-nowrap max-md:col-span-full md:sticky"
                >
                  <span className="flex items-center gap-3">
                    <Sternmarke name={l.name} className="size-11 text-18 max-md:hidden" />
                    {l.name}
                  </span>
                </th>
                {stufen.map((s) => {
                  const wert = stand[`${l.id}|${s.id}`] ?? null;
                  return (
                    <td key={s.id} role="cell" className="p-0">
                      <button
                        type="button"
                        onClick={() => void setze(l, s, wert, naechsterFortschritt(wert), true)}
                        aria-label={fuelle(texte.zelleAria, {
                          name: l.name,
                          stufe: fuelle(texte.stufe, { nr: s.nr }),
                          status: name(wert),
                          naechster: name(naechsterFortschritt(wert)),
                        })}
                        className={klassen(
                          'flex min-h-16 w-full druck cursor-pointer flex-col items-center justify-center gap-0.5 transition-colors duration-(--dauer-wechsel) hover:inset-ring-3 hover:inset-ring-tinte md:min-w-14',
                          wert === 'abgeschlossen' ? 'text-weiss' : 'text-tinte',
                          FLIESE[wert ?? 'offen'].grund,
                        )}
                      >
                        <Fuellstern status={wert ?? 'offen'} />
                        <span aria-hidden className="text-16 leading-none font-bold md:hidden">
                          {s.nr}
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Steht über der Leiste im Bild, solange die Tabelle weiter unten endet */}
      <div
        className={klassen(
          'sticky bottom-26 z-2 flex min-h-14 items-center justify-between gap-4 rounded-md px-4 py-1 lg:bottom-4',
          meldung && 'bg-gruen-950 text-weiss',
        )}
        data-taglicht=""
      >
        <p role="status" className="min-w-0 text-16 leading-snug font-bold md:text-18">
          {meldung?.text}
        </p>
        {meldung?.zurueck ? (
          <button
            type="button"
            onClick={meldung.zurueck}
            className="inline-flex min-h-12 shrink-0 druck cursor-pointer items-center gap-2 text-18 font-bold text-gold underline decoration-2 underline-offset-6"
          >
            <Undo2 aria-hidden className="size-5" />
            {texte.rueckgaengig}
          </button>
        ) : null}
      </div>
    </div>
  );
}
