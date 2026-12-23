import '@/app/gestaltung/handwerk.css';
import type { CSSProperties, SVGProps } from 'react';
import { kachel } from '@/lib/ornament/geometrie';
import { stern } from '@/lib/ornament/stern';
import { cn } from '@/lib/utils';
import { Bild } from '../../Bild';
import type { Kuerzel } from '../stil';
import ebru from './ebru.webp';
import hinten from './kaati-hinten.svg';
import mitte from './kaati-mitte.svg';
import vorn from './kaati-vorn.svg';
import kilim from './kilim.svg';

/** Helles Holz, Perlmutt (Sedef), rotes Holz: Hauptstern, zweite und dritte Form; der Grund ist dunkles Nussholz */
const INTARSIEN = ['var(--color-gold)', 'var(--color-papier)', 'var(--color-koralle)'];

/** Türfeld nach Kündekâri mit Perlmutt; `mitte` = Lage eines Hauptsterns, `id` eindeutig je Seite */
function Holz({ id, groesse, mitte, ...svg }: { id: string; groesse: number; mitte?: [number, number] } & SVGProps<SVGSVGElement>) {
  const k = kachel('tuer72', groesse);
  const nut = groesse / 22;
  return (
    <svg aria-hidden="true" {...svg}>
      <defs>
        <pattern
          id={id}
          width={k.breite}
          height={k.hoehe}
          patternUnits="userSpaceOnUse"
          patternTransform={mitte ? `translate(${mitte.join(' ')})` : undefined}
        >
          <rect width={k.breite} height={k.hoehe} className="fill-gold-tief" />
          {k.flaechen.map((d, i) => (
            <path key={i} d={d} style={{ fill: INTARSIEN[Math.min(i, 2)] }} />
          ))}
          {/* Perlmutt im Kern jedes Hauptsterns: dieselbe Form, kleiner */}
          {[
            [0, 0],
            [k.breite, 0],
            [k.breite / 2, k.hoehe / 2],
            [0, k.hoehe],
            [k.breite, k.hoehe],
          ].map(([x, y]) => (
            <g key={`${x}/${y}`} transform={`translate(${x} ${y})`}>
              <path d={stern(10, groesse * 0.27, groesse * 0.18, 0)} className="fill-gruen-950" />
              <path d={stern(10, groesse * 0.235, groesse * 0.155, 0)} className="fill-papier" />
              <path d={stern(10, groesse * 0.1, groesse * 0.066, 0)} className="fill-koralle" />
            </g>
          ))}
          <g fill="none" strokeLinejoin="round">
            <path d={k.linien} strokeWidth={nut} className="stroke-gruen-950" />
            <path d={k.linien} strokeWidth={nut * 0.3} className="stroke-gold" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

const bogen = (src: string, groesse: string): CSSProperties => ({ backgroundImage: `url(${src})`, backgroundSize: groesse });

/**
 * Handwerk einer Organisation (ADR 0055): vier Mustersprachen, an denen man jede sofort erkennt – AT Holztür (Kündekâri
 * mit Perlmutt), KT Papierschnitt (Kaatı) aus drei Bögen, GT Kilim, KGT Marmorpapier (Ebru). Füllt seinen Rahmen
 * (`relative`), rein dekorativ. `wand`: über die ganze Breite aneinandergereiht statt als ein Bild.
 * Bilder aus `scripts/ornament/handwerk.mjs` und `ebru.mjs`.
 */
export function Handwerk({
  org,
  id,
  wand = false,
  sofort = false,
  className,
}: {
  org: Kuerzel;
  id: string;
  wand?: boolean;
  /** Steht im ersten Bild: gleich laden */
  sofort?: boolean;
  className?: string;
}) {
  const rahmen = cn('absolute inset-0 overflow-clip', className);
  if (org === 'at')
    return wand ? (
      <span aria-hidden className={cn(rahmen, 'block')}>
        <Holz id={`holz-${id}`} groesse={170} mitte={[0, 88]} className="size-full" />
      </span>
    ) : (
      // Zwei Flügel, der Stern liegt genau auf der Fuge; dahinter Licht
      <span aria-hidden className={cn(rahmen, 'block bg-lampe')}>
        {(['links', 'rechts'] as const).map((seite, i) => (
          <span key={seite} data-seite={seite} className="handwerk-fluegel absolute inset-y-0 block w-1/2">
            <Holz
              id={`holz-${id}-${seite}`}
              groesse={360}
              mitte={[i ? 0 : 240, 400]}
              viewBox="0 0 240 1000"
              preserveAspectRatio={i ? 'xMinYMid slice' : 'xMaxYMid slice'}
              className={cn('size-full', i ? 'border-l-3' : 'border-r-3', 'border-gruen-950')}
            />
          </span>
        ))}
      </span>
    );
  if (org === 'kt')
    return (
      <span aria-hidden className={cn(rahmen, 'block bg-org-kt')}>
        {[hinten, mitte, vorn].map((b, i) => (
          <span
            key={b.src}
            className="handwerk-bogen absolute inset-0 block bg-bottom bg-repeat-x"
            style={{ ...bogen(b.src, 'auto 100%'), '--tiefe': i } as CSSProperties}
          />
        ))}
      </span>
    );
  if (org === 'gt')
    return (
      <span aria-hidden className={cn(rahmen, 'block bg-org-gt-text')}>
        <span
          className={cn('absolute inset-0 block', wand ? 'bg-center bg-repeat' : 'handwerk-gewebe bg-top bg-repeat-y')}
          style={bogen(kilim.src, wand ? '30rem auto' : '100% auto')}
        />
      </span>
    );
  return (
    <span aria-hidden className={cn(rahmen, 'block bg-org-kgt')}>
      <Bild
        src={ebru}
        alt=""
        loading={sofort ? 'eager' : 'lazy'}
        fetchPriority={sofort ? 'high' : undefined}
        sizes={wand ? '100vw' : '(min-width: 1024px) 24rem, 60vw'}
        className={cn('size-full object-cover', wand ? null : 'handwerk-wasser')}
      />
    </span>
  );
}

/** Bogenform des Tors je Organisation (`haus.css`): Kielbogen, Fächerbogen, Stufennische, Rundbogen */
export const TORFORM: Record<Kuerzel, string> = { at: 'tor-kiel', kt: 'tor-faecher', gt: 'tor-stufen', kgt: 'tor-rund' };
