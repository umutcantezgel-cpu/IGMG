/** Glasuren der gelösten Aufgaben, der Reihe nach */
const GLASUR = ['bg-kobalt', 'bg-gold', 'bg-tuerkis', 'bg-koralle', 'bg-gruen-700'];

/**
 * Lektionsleiste (B-28): füllt sich je abgeschlossener Aufgabe vom Zeilenanfang aus (`scale` auf der Füllung, Ursprung
 * am Anfang; in Rechts-nach-links wird die Leiste über `rtl:` gespiegelt). Bei reduzierter Bewegung ohne Übergang.
 * `role="progressbar"` mit Wert in Prozent und lesbarem Text.
 */
export function Fortschrittsleiste({
  anteil,
  beschriftung,
  wertText,
  fliesen,
}: {
  anteil: number;
  beschriftung: string;
  wertText?: string;
  /** Je Aufgabe eine Fliese: gelöst = glasiert (ADR 0055); `hier` ist die laufende. Bis 24 Aufgaben, sonst die Leiste. */
  fliesen?: { gesetzt: readonly boolean[]; hier: number };
}) {
  const a = Math.max(0, Math.min(1, Number.isFinite(anteil) ? anteil : 0));
  if (fliesen && fliesen.gesetzt.length <= 24) {
    return (
      <div
        role="progressbar"
        aria-label={beschriftung}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(a * 100)}
        aria-valuetext={wertText}
        className="flex w-full items-center gap-0.5 md:gap-1.5"
      >
        {fliesen.gesetzt.map((da, i) => (
          <span key={i} className="flex min-w-0 flex-1 basis-0 items-center md:max-w-14">
            <span
              className={`aspect-square w-full transition duration-(--dauer-wechsel) ease-standard sternform motion-reduce:transition-none ${da ? GLASUR[i % GLASUR.length] : i === fliesen.hier ? 'scale-90 bg-tinte' : 'scale-75 bg-gruen-100'}`}
            />
          </span>
        ))}
      </div>
    );
  }
  return (
    <div
      role="progressbar"
      aria-label={beschriftung}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(a * 100)}
      aria-valuetext={wertText}
      className="relative h-3 w-full overflow-hidden rounded-pill bg-gruen-100 rtl:-scale-x-100"
    >
      <div
        className="absolute inset-0 rounded-pill bg-gruen-700 transition-transform duration-(--dauer-wechsel) ease-standard motion-reduce:transition-none"
        style={{ scale: `${a} 1`, transformOrigin: '0 50%' }}
      />
    </div>
  );
}
