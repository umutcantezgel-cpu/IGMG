'use client';

import { useState } from 'react';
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
  /** „Gespeichert: {name}, {stufe} – {status}“ */
  gespeichert: string;
  fehler: string;
  legende: string;
};

const ANTEIL: Record<'offen' | FortschrittStatus, number> = { offen: 0, begonnen: 1 / 3, sicher: 2 / 3, abgeschlossen: 1 };

/** Ecken des Achtsterns (Anteile wie `sternform`) auf 24 × 24 */
const STERN = 'M12 0L15.51 3.51H20.49V8.49L24 12L20.49 15.51V20.49H15.51L12 24L8.49 20.49H3.51V15.51L0 12L3.51 8.49V3.51H8.49Z';

/** Fliese je Stand: Grund, Füllung des Sterns, Umriss */
const FLIESE: Record<'offen' | FortschrittStatus, { grund: string; fuellung: string; umriss: string }> = {
  offen: { grund: 'bg-weiss', fuellung: '', umriss: 'stroke-rand' },
  begonnen: { grund: 'bg-gruen-100', fuellung: 'fill-gruen-700', umriss: 'stroke-gruen-700' },
  sicher: { grund: 'bg-tuerkis-hell', fuellung: 'fill-kobalt', umriss: 'stroke-kobalt' },
  abgeschlossen: { grund: 'bg-kobalt', fuellung: 'fill-gold', umriss: 'stroke-gold' },
};

/** Füllstand als Achtstern (nicht nur Farbe, WCAG 1.4.1): leer, ein Drittel, zwei Drittel, voll mit Häkchen. */
function Fuellstern({ status }: { status: 'offen' | FortschrittStatus }) {
  const a = ANTEIL[status];
  const f = FLIESE[status];
  return (
    <svg aria-hidden viewBox="-1 -1 26 26" className="size-8 shrink-0">
      {a ? <path d={STERN} className={f.fuellung} style={{ clipPath: `inset(${((1 - a) * 100).toFixed(0)}% 0 0 0)` }} /> : null}
      <path d={STERN} fill="none" strokeWidth="1.5" className={f.umriss} strokeDasharray={a ? undefined : '2 2'} />
      {a === 1 ? (
        <path
          d="M7.5 12.5l3.2 3.2L17 9"
          fill="none"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-tinte"
        />
      ) : null}
    </svg>
  );
}

/**
 * Fortschritt je Stufe (AUFTRAG 3.5): Raster Lernende × Stufen einer Kursart. Ein Druck schaltet die Zelle weiter (offen →
 * begonnen → sicher → abgeschlossen → offen) und speichert sofort; scheitert das Speichern, springt sie zurück.
 * Erste Spalte bleibt beim waagerechten Blättern stehen. Jede Zelle ist eine Fliese – mit der Gruppe wächst ein Mosaik.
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
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);
  const name = (s: Stand) => texte.status[s ?? 'offen'];

  async function weiter(l: { id: string; name: string }, s: { id: string; nr: number }) {
    const schluessel = `${l.id}|${s.id}`;
    const vorher = stand[schluessel] ?? null;
    const neu = naechsterFortschritt(vorher);
    setStand((alt) => ({ ...alt, [schluessel]: neu }));
    const r = await speichereFortschritt({ gruppeId, lernendeId: l.id, stufeId: s.id, status: neu }).catch(() => null);
    if (r?.ok && r.wert) {
      setMeldung({
        text: fuelle(texte.gespeichert, { name: l.name, stufe: fuelle(texte.stufe, { nr: s.nr }), status: name(neu) }),
        fehler: false,
      });
    } else {
      setStand((alt) => ({ ...alt, [schluessel]: vorher }));
      setMeldung({ text: texte.fehler, fehler: true });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <dl aria-label={texte.legende} className="flex flex-wrap gap-x-5 gap-y-2 text-16 text-tinte-2">
        {(['offen', 'begonnen', 'sicher', 'abgeschlossen'] as const).map((s) => (
          <div key={s} className="flex items-center gap-2">
            <dt>
              <span className={klassen('grid size-12 place-items-center', FLIESE[s].grund)}>
                <Fuellstern status={s} />
              </span>
            </dt>
            <dd className="font-bold text-tinte">{texte.status[s]}</dd>
          </div>
        ))}
      </dl>
      <div className="relative overflow-x-auto border-y-2 border-tinte py-1.5">
        <table className="w-full border-separate border-spacing-1 text-left">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-1 bg-papier py-3 pr-4 text-16 font-bold">
                {texte.lernende}
              </th>
              {stufen.map((s) => (
                <th key={s.id} scope="col" className="px-1 py-3 text-center text-16 font-bold whitespace-nowrap">
                  <abbr title={s.titel} className="no-underline">
                    {fuelle(texte.stufe, { nr: s.nr })}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lernende.map((l) => (
              <tr key={l.id}>
                <th scope="row" className="sticky left-0 z-1 bg-papier py-1 pr-4 text-18 font-bold whitespace-nowrap">
                  <span className="flex items-center gap-3">
                    <Sternmarke name={l.name} className="size-11 text-18 max-sm:hidden" />
                    {l.name}
                  </span>
                </th>
                {stufen.map((s) => {
                  const wert = stand[`${l.id}|${s.id}`] ?? null;
                  return (
                    <td key={s.id} className="p-0">
                      <button
                        type="button"
                        onClick={() => void weiter(l, s)}
                        aria-label={fuelle(texte.zelleAria, {
                          name: l.name,
                          stufe: fuelle(texte.stufe, { nr: s.nr }),
                          status: name(wert),
                          naechster: name(naechsterFortschritt(wert)),
                        })}
                        className={klassen(
                          'grid min-h-16 w-full min-w-14 druck cursor-pointer place-items-center transition-colors duration-(--dauer-wechsel) hover:inset-ring-3 hover:inset-ring-tinte',
                          FLIESE[wert ?? 'offen'].grund,
                        )}
                      >
                        <Fuellstern status={wert ?? 'offen'} />
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p role="status" className={klassen('min-h-6 text-16 font-bold', meldung?.fehler ? 'text-fehler' : 'text-gruen-800')}>
        {meldung?.text}
      </p>
    </div>
  );
}
