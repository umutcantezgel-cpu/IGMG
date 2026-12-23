import type { ReactNode } from 'react';
import type { BlockTyp } from '@/lib/validierung/bloecke';
import { stern } from '@/lib/ornament/geometrie';
import { cn } from '@/lib/utils';

/** Liegende Balken: Zeilen Text im Schema */
const balken = (...z: [x: number, y: number, b: number, h?: number][]) =>
  z.map(([x, y, b, h = 4]) => `M${x} ${y}h${b}v${h}h${-b}z`).join('');

/** Berglinie als Zeichen für ein Foto */
const foto = (x: number, y: number, b: number, h: number, farbe: string) => (
  <g key={`${x}-${y}`}>
    <path d={`M${x} ${y}h${b}v${h}h${-b}z`} className={farbe} />
    <path
      d={`M${x} ${y + h}v${-h * 0.3}l${b * 0.3} ${-h * 0.3} ${b * 0.25} ${h * 0.25} ${b * 0.2} ${-h * 0.16} ${b * 0.25} ${h * 0.21}v${h * 0.3}z`}
      className="fill-gruen-950/60"
    />
  </g>
);

const BILD: Record<BlockTyp, ReactNode> = {
  text: (
    <>
      <path d={balken([12, 10, 52, 6])} className="fill-gruen-950" />
      <path d={balken([12, 23, 96], [12, 32, 90], [12, 41, 96], [12, 50, 48])} className="fill-rand" />
    </>
  ),
  bild: foto(0, 0, 120, 60, 'fill-tuerkis-hell'),
  galerie: (
    <>
      {foto(6, 5, 34, 23, 'fill-tuerkis-hell')}
      {foto(43, 5, 34, 23, 'fill-gold')}
      {foto(80, 5, 34, 23, 'fill-koralle')}
      {foto(6, 32, 34, 23, 'fill-gold')}
      {foto(43, 32, 34, 23, 'fill-koralle')}
      {foto(80, 32, 34, 23, 'fill-tuerkis-hell')}
    </>
  ),
  aufruf: (
    <>
      <path d="M0 0h120v60H0z" className="fill-gruen-700" />
      <path d={balken([12, 12, 64, 6], [12, 24, 80])} className="fill-weiss" />
      <path d="M12 38h40l5 6-5 6H12l-5-6z" className="fill-gold" />
    </>
  ),
  faq: (
    <>
      <path d={balken([12, 8, 60], [12, 38, 48], [12, 52, 66])} className="fill-gruen-950" />
      <path d={balken([12, 17, 82, 3], [12, 24, 70, 3])} className="fill-rand" />
      <path d="M12 32h96M12 46h96" className="stroke-rand" />
      <path d="m102 12 3-3 3 3M102 39l3 3 3-3M102 53l3 3 3-3" className="fill-none stroke-kobalt" strokeWidth={2} />
    </>
  ),
  trenner: (
    <>
      <path d="M8 30h38M74 30h38" className="stroke-gold-tief" strokeWidth={2} />
      <path d={stern(8, 9, 6.9)} transform="translate(60 30)" className="fill-gold" />
    </>
  ),
  spalten: (
    <>
      <path d="M8 8h32v44H8zM44 8h32v44H44zM80 8h32v44H80z" className="fill-gruen-100" />
      <path d={balken([12, 13, 18], [48, 13, 22], [84, 13, 16])} className="fill-gruen-950" />
      <path
        d={balken([12, 23, 24, 3], [12, 30, 20, 3], [48, 23, 24, 3], [48, 30, 22, 3], [84, 23, 24, 3], [84, 30, 18, 3])}
        className="fill-tinte-3"
      />
    </>
  ),
  termine: (
    <>
      {[8, 34].map((y, i) => (
        <g key={y}>
          <path d={`M10 ${y}h20v18H10z`} className={i ? 'fill-kobalt' : 'fill-koralle'} />
          <path d={balken([36, y + 2, 56])} className="fill-gruen-950" />
          <path d={balken([36, y + 11, 40])} className="fill-rand" />
        </g>
      ))}
    </>
  ),
  nachrichten: (
    <>
      {foto(8, 8, 48, 26, 'fill-tuerkis-hell')}
      {foto(64, 8, 48, 26, 'fill-gold')}
      <path d={balken([8, 40, 40], [64, 40, 44])} className="fill-gruen-950" />
      <path d={balken([8, 49, 30], [64, 49, 26])} className="fill-rand" />
    </>
  ),
  kontakt: (
    <>
      <path d={balken([12, 10, 44, 6])} className="fill-gruen-950" />
      <path d={balken([22, 24, 40], [22, 35, 34], [22, 46, 44])} className="fill-rand" />
      <path d="M12 23h6v6h-6zM12 34h6v6h-6zM12 45h6v6h-6z" className="fill-tuerkis" />
      <path d="M76 8h36v44H76z" className="fill-gruen-100" />
      <path d="M94 46c-8-9-11-13-11-19a11 11 0 0 1 22 0c0 6-3 10-11 19z" className="fill-koralle" />
    </>
  ),
  download: (
    <>
      <path d="M12 6h26l10 10v38H12z" className="fill-koralle" />
      <path d="M38 6v10h10z" className="fill-gruen-950/40" />
      <path d={balken([58, 16, 48, 5])} className="fill-gruen-950" />
      <path d={balken([58, 27, 34])} className="fill-rand" />
      <path d="M64 38v9m-5-5 5 5 5-5M58 52h12" className="fill-none stroke-gruen-700" strokeWidth={2.5} />
    </>
  ),
  gebetszeiten: (
    <>
      <path d="M0 0h120v60H0z" className="fill-gruen-950" />
      <path d="M10 44C28 14 92 14 110 44" className="fill-none stroke-tuerkis-hell" strokeWidth={2} />
      {[
        [18, 34],
        [36, 25],
        [60, 21.5],
        [84, 25],
        [102, 34],
      ].map(([x, y], i) => (
        <path key={x} d={stern(8, i === 2 ? 8 : 4.5, i === 2 ? 6.1 : 3.4)} transform={`translate(${x} ${y})`} className="fill-gold" />
      ))}
      <path d={balken([12, 50, 16], [34, 50, 16], [56, 50, 16], [78, 50, 16])} className="fill-weiss/70" />
    </>
  ),
  vers: (
    <>
      <path d="M0 0h120v60H0z" className="fill-lampe" />
      <path d="M6 6h108v48H6z" className="fill-none stroke-gold-tief" strokeWidth={2} />
      <path d={balken([30, 18, 72, 5], [44, 29, 58, 5], [66, 40, 36, 5])} className="fill-gruen-950" />
      <path d={stern(8, 7, 5.4)} transform="translate(20 42)" className="fill-gold-tief" />
    </>
  ),
  hadith: (
    <>
      <path d="M0 0h120v60H0z" className="fill-sand" />
      <path d="M12 8h4v44h-4z" className="fill-gold-tief" />
      <path d={balken([26, 11, 80, 5], [26, 22, 70, 5], [26, 33, 76, 5])} className="fill-gruen-950" />
      <path d={balken([26, 46, 34])} className="fill-gold-tief" />
    </>
  ),
};

/** Schema eines Bausteins: So ungefähr sieht er später auf der Seite aus. Dekorativ, der Name steht immer daneben. */
export function Bausteinbild({ typ, className }: { typ: BlockTyp; className?: string }) {
  return (
    <svg viewBox="0 0 120 60" preserveAspectRatio="xMidYMid slice" aria-hidden data-taglicht className={cn('block bg-weiss', className)}>
      {BILD[typ]}
    </svg>
  );
}
