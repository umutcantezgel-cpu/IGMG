import type { EingangArt } from '@/lib/eingaenge/arten';

/** Farbe je Eingangsart: Fach, Umschlag und Briefbogen derselben Art gehören zusammen. */
export const ART_FARBE: Record<EingangArt, { fuellung: string; flaeche: string }> = {
  voranmeldung: { fuellung: 'fill-salbei', flaeche: 'bg-salbei text-weiss' },
  veranstaltungsanmeldung: { fuellung: 'fill-koralle', flaeche: 'bg-koralle text-weiss' },
  mitgliedsantrag: { fuellung: 'fill-gruen-700', flaeche: 'bg-gruen-700 text-weiss' },
  kontakt: { fuellung: 'fill-kobalt', flaeche: 'bg-zypresse text-weiss' },
  moschee_anfrage: { fuellung: 'fill-gold', flaeche: 'bg-gold text-tinte' },
};

/** Kleiner Umschlag vor einer Zeile: neu = zu und farbig, sonst geöffnet mit dem Blatt darin. */
export function Umschlag({ neu, fuellung }: { neu: boolean; fuellung: string }) {
  return (
    <svg viewBox="0 0 48 40" aria-hidden className="glasur-auf-grund h-10 w-12 shrink-0">
      {neu ? (
        <>
          <path d="M2 8h44v30H2z" className={fuellung} />
          <path d="m2 8 22 18L46 8" className="fill-none stroke-weiss" strokeWidth="3" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M2 16 24 1l22 15v22H2z" className="fill-gruen-100" />
          <path d="M9 8h30v22H9z" className="fill-weiss stroke-rand" strokeWidth="1.500" />
          <path d="M14 14h20M14 19h14" className="fill-none stroke-rand" strokeWidth="2" />
          <path d="m2 16 22 15 22-15v22H2z" className="fill-weiss stroke-rand" strokeWidth="1.500" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

/** Briefe, die aus einem Fach schauen: einer je Eintrag, höchstens sechs; das leere Fach bleibt leer. */
export function FachInhalt({ anzahl, fuellung, zettel = false }: { anzahl: number; fuellung: string; zettel?: boolean }) {
  const n = Math.min(anzahl, 6);
  return (
    <svg
      viewBox="0 0 160 100"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
      className="absolute inset-0 size-full motion-safe:transition-transform motion-safe:duration-(--dauer-wechsel) motion-safe:ease-eintritt motion-safe:group-hover:-translate-y-2"
    >
      {Array.from({ length: n }, (_, k) => {
        const i = n - 1 - k; // hinten zuerst
        const x = 26 + ((i * 7) % 5) * 3;
        const y = 58 - i * 10;
        const dreh = `rotate(${((i * 5) % 7) - 3} 80 100)`;
        return zettel ? (
          <g key={i} transform={dreh}>
            <path d={`M${x} ${y}h104v80H${x}z`} className={i % 2 ? 'fill-gruen-100' : 'fill-weiss'} />
            <path d={`M${x} ${y}h104v9H${x}z`} className={fuellung} />
            <circle cx={x + 52} cy={y + 17} r="3.500" className="fill-gruen-950" />
          </g>
        ) : (
          <g key={i} transform={dreh}>
            <path d={`M${x} ${y}h104v80H${x}z`} className={i % 2 ? 'fill-gruen-100' : 'fill-weiss'} />
            <path d={`m${x} ${y} 52 34 52-34z`} className={fuellung} />
          </g>
        );
      })}
    </svg>
  );
}
