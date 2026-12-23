import type { ReactNode } from 'react';
import { stern } from '@/lib/ornament/geometrie';

const S = (r: number) => stern(8, r, r * 0.7654);

/**
 * Gegenstände für die leeren Listen der Verwaltung (ADR 0055), gezeichnet wie die der Wandnischen in „Mein Bereich“
 * (`mein-bereich/Gegenstaende`): flach in Glasurfarben, Zeichenfläche 120 × 120, alle stehen auf der Unterkante.
 */
export const DINGE: Record<string, ReactNode> = {
  // Brieffächer: ein Kästchen mit sechs leeren Fächern, in einem liegt noch ein Brief
  faecher: (
    <>
      <path d="M8 10h104v110H8z" className="fill-gold" />
      {[18, 52, 86].flatMap((y) => [16, 63].map((x) => <path key={`${x}-${y}`} d={`M${x} ${y}h41v26H${x}z`} className="fill-gruen-950" />))}
      <path d="M67 60h33v18H67z" className="fill-weiss" />
      <path d="m67 60 16.500 11L100 60" className="fill-none stroke-koralle" strokeWidth="3" />
      <path d="M8 10h104v5H8z" className="fill-koralle" />
    </>
  ),
  // Werkzeugkiste mit Zollstock
  werkzeug: (
    <>
      <path d="M36 58V38h48v20h-8V46H44v12z" className="fill-tinte" />
      <path d="M70 6h10v52H70zM80 6h26v10H80zM96 16h10v42H96z" className="fill-gold" />
      <path d="M10 58h100v62H10z" className="fill-koralle" />
      <path d="M10 58h100v14H10z" className="fill-gruen-950" />
      <path d={S(15)} transform="translate(60 94)" className="fill-gold" />
      <path d="M22 66h14v14H22zM84 66h14v14H84z" className="fill-weiss" />
    </>
  ),
  // Große Trommel (davul) mit Schlägel: Damit wurde früher angesagt, was ansteht
  trommel: (
    <>
      <path d="M16 46c0-22 88-22 88 0v44c0 40-88 40-88 0z" className="fill-koralle" />
      <path d="m16 52 15 58 15-50 14 57 14-57 15 50 15-58" className="fill-none stroke-lampe" strokeWidth="4" />
      <ellipse cx="60" cy="46" rx="44" ry="17" className="fill-lampe" />
      <ellipse cx="60" cy="46" rx="44" ry="17" className="fill-none stroke-gold" strokeWidth="6" />
      <path d="M104 4 64 38l5 6 40-34z" className="fill-gruen-950" />
      <circle cx="66" cy="41" r="8" className="fill-gruen-950" />
    </>
  ),
  // Blatt mit Siegel, daneben der Siegellack
  siegel: (
    <>
      <path d="M12 14h72v106H12z" className="fill-weiss" />
      <path d="M22 28h40M22 42h52M22 56h46" className="fill-none stroke-tinte" strokeWidth="4" />
      <path d="M44 92 34 118l12-5 7 7 6-22zM60 92l10 26-12-5-7 7-6-22z" className="fill-gruen-700" />
      <path d={S(24)} transform="translate(52 86)" className="fill-koralle" />
      <path d={S(12)} transform="translate(52 86)" className="fill-lampe" />
      <path d="M92 46h16v74H92z" className="fill-koralle" />
      <path d="M96 30c0-8 8-8 8-20 6 10 4 18 0 24z" className="fill-gold" />
      <path d="M90 100h20v20H90z" className="fill-gold" />
    </>
  ),
  // Bildschirm auf dem Fuß, wie im Gebetsraum
  bildschirm: (
    <>
      <path d="M4 14h112v76H4z" className="fill-tinte" />
      <path d="M11 21h98v62H11z" className="fill-tuerkis" />
      <path d={S(22)} transform="translate(60 52)" className="fill-gold" />
      <path d="M60 41v12l8 5" className="fill-none stroke-tinte" strokeWidth="5" />
      <path d="M54 90h12v18H54zM32 108h56v12H32z" className="fill-tinte" />
    </>
  ),
  // Bilderrahmen
  rahmen: (
    <>
      <path d="M8 22h70v98H8z" className="fill-gold" />
      <path d="M17 31h52v80H17z" className="fill-kobalt" />
      <path d={S(20)} transform="translate(43 71)" className="fill-weiss" />
      <path d={S(9)} transform="translate(43 71)" className="fill-koralle" />
      <path d="M62 58h54v62H62z" className="fill-gruen-950" />
      <path d="M69 65h40v48H69z" className="fill-tuerkis-hell" />
      <path d="M69 113V96l14-13 12 12 6-5 8 8v15z" className="fill-gruen-700" />
    </>
  ),
  // Geflochtener Korb
  korb: (
    <>
      <path d="M24 46C24 2 96 2 96 46h-9C87 14 33 14 33 46z" className="fill-koralle" />
      <path d="M8 46h104l-13 74H21z" className="fill-gold" />
      {[62, 80, 98].map((y, r) =>
        [0, 1, 2, 3].map((i) => (
          <path key={`${y}-${i}`} d={`M${24 + r * 3 + i * 19 + (r % 2) * 8} ${y}h11v9h-11z`} className="fill-gold-tief" />
        )),
      )}
      <path d="M4 40h112v12H4z" className="fill-koralle" />
    </>
  ),
  // Mikrofon auf dem Tisch
  mikrofon: (
    <>
      <path d="M38 8h36v52a18 18 0 0 1-36 0z" className="fill-gold" />
      <path d="M38 20h36M38 32h36M38 44h36" className="fill-none stroke-gold-tief" strokeWidth="4" />
      <path d="M26 46v12c0 40 60 40 60 0V46" className="fill-none stroke-lampe" strokeWidth="6" />
      <path d="M53 88h6v20h-6zM30 106h52v14H30z" className="fill-lampe" />
    </>
  ),
  // Lupe über einem Registerbuch: nichts gefunden
  lupe: (
    <>
      <path d="M8 26h70v94H8z" className="fill-koralle" />
      <path d="M16 26h62v94H16z" className="fill-lampe" />
      <path d="M26 42h40M26 58h40M26 74h26M26 90h34" className="fill-none stroke-tinte/40" strokeWidth="4" />
      <path d="m88 84 24 28-9 8-24-29z" className="fill-gold" />
      <circle cx="73" cy="67" r="27" className="fill-tuerkis-hell stroke-gruen-950" strokeWidth="8" />
    </>
  ),
};
