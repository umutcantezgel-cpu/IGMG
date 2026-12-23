import { Himmel } from '@/components/website/ornament/Himmel';
import type { StartseitenAbschnitt } from '@/lib/startseite/abschnitte';
import { stern } from '@/lib/ornament/geometrie';

const zeile = (x: number, y: number, b: number, h = 5) => `M${x} ${y}h${b}v${h}h${-b}z`;

const BILD: Record<StartseitenAbschnitt, React.ReactNode> = {
  // Großes Bild mit Bogen links, Text und zwei Wege rechts
  moschee: (
    <>
      <path d="M0 0h200v110H0z" className="fill-papier" />
      <path d="M0 0h104v110H0z" className="fill-tuerkis" />
      <path d="M22 110V58C22 38 40 28 52 14c12 14 30 24 30 44v52z" className="fill-gruen-950" />
      <path d="M32 110V60c0-14 12-22 20-32 8 10 20 18 20 32v50z" className="fill-gold" />
      <path d={zeile(116, 24, 62, 9) + zeile(116, 38, 44, 9)} className="fill-gruen-950" />
      <path d={zeile(116, 58, 70) + zeile(116, 68, 64) + zeile(116, 78, 40)} className="fill-rand" />
    </>
  ),
  // Drei Kalenderblätter nebeneinander
  veranstaltungen: (
    <>
      <path d="M0 0h200v110H0z" className="fill-gruen-100" />
      <path d={zeile(12, 10, 74, 9)} className="fill-gruen-950" />
      {['fill-koralle', 'fill-kobalt', 'fill-tuerkis'].map((f, i) => (
        <g key={f} transform={`translate(${12 + i * 60} 30)`}>
          <path d="M0 0h56v68H0z" className="fill-weiss" />
          <path d="M0 0h56v7H0z" className="fill-gruen-950" />
          <path d="M8 15h24v22H8z" className={f} />
          <path d={zeile(8, 46, 40) + zeile(8, 55, 28)} className="fill-rand" />
        </g>
      ))}
    </>
  ),
  // Ein Aufmacher, daneben drei Zeilen
  neuigkeiten: (
    <>
      <path d="M0 0h200v110H0z" className="fill-weiss" />
      <path d="M0 0h112v110H0z" className="fill-kobalt" />
      <path d={stern(12, 40, 28)} transform="translate(74 38)" className="fill-none stroke-tuerkis-hell" strokeWidth="2" />
      <path d={zeile(12, 76, 72, 9) + zeile(12, 90, 48, 9)} className="fill-weiss" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(122 ${10 + i * 32})`}>
          <path d="M0 0h20v22H0z" className={['fill-koralle', 'fill-gold', 'fill-tuerkis'][i]} />
          <path d={zeile(26, 3, 42) + zeile(26, 12, 30)} className="fill-rand" />
        </g>
      ))}
    </>
  ),
  // Helles Band: eine Predigt groß, darunter bis zu drei Themen
  dachverband: (
    <>
      <path d="M0 0h200v110H0z" className="fill-sand" />
      <path d={zeile(12, 10, 88, 9)} className="fill-gruen-950" />
      <path d="M12 28h176v34H12z" className="fill-gruen-700" />
      <path d={zeile(22, 38, 90, 6) + zeile(22, 49, 60, 5)} className="fill-weiss" />
      <path d="M12 70h54v30H12zM73 70h54v30H73zM134 70h54v30h-54z" className="fill-weiss" />
      <path d={zeile(18, 78, 34) + zeile(79, 78, 34) + zeile(140, 78, 34)} className="fill-rand" />
    </>
  ),
  // Dunkle Seite mit Rosette, zwei Textspalten
  desTages: (
    <>
      <path d="M0 0h200v110H0z" className="fill-gruen-950" />
      {[46, 36, 26].map((r) => (
        <path key={r} d={stern(8, r, r * 0.7654)} transform="translate(100 55)" className="fill-none stroke-gold" strokeWidth="1.600" />
      ))}
      <path d={zeile(14, 40, 44) + zeile(20, 52, 32) + zeile(142, 40, 44) + zeile(148, 52, 32)} className="fill-lampe" />
    </>
  ),
};

/** Schema eines Abschnitts der Startseite, in seinen echten Farben und seinem echten Aufbau. Dekorativ, der Name steht daneben. */
export function Abschnittsbild({ abschnitt }: { abschnitt: StartseitenAbschnitt }) {
  return (
    <svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" aria-hidden data-taglicht className="size-full">
      {BILD[abschnitt]}
    </svg>
  );
}

/** Der feste Kopf der Startseite im Kleinen: Himmel, Begrüßung, zwei Knöpfe */
export function Kopfbild() {
  return (
    <span aria-hidden data-licht="aksam" className="relative isolate block size-full bg-licht-1">
      <Himmel id="kopfbild" reihen={[2, 4, 6]} className="-z-10" />
      <svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <path d={zeile(14, 30, 96, 13) + zeile(14, 48, 70, 13)} className="fill-weiss" />
        <rect x="14" y="76" width="44" height="14" rx="7" className="fill-gold" />
        <rect x="64" y="76" width="44" height="14" rx="7" className="fill-none stroke-weiss" strokeWidth="2" />
      </svg>
    </span>
  );
}
