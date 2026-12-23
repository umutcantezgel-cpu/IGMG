import '@/app/gestaltung/tesbih.css';
import { klassen } from '@/lib/klassen';
import { stern } from '@/lib/ornament/stern';
import type { Farbe } from './stand';

/** Perle und Bühne gehören zusammen wie Glasur und Grund: jede Farbe leuchtet auf ihrer Gegenfarbe. Den Stein mischt `tesbih.css`. */
export const BUEHNE: Record<
  Farbe,
  { flaeche: string; stein: string; schatten: string; stern: string; faden: string; quaste: string; rille: string; dunkel: boolean }
> = {
  bernstein: {
    flaeche: 'bg-zypresse text-weiss',
    stein: 'tesbih-bernstein',
    schatten: 'fill-gold-tief',
    stern: 'fill-lampe',
    faden: 'stroke-weiss',
    quaste: 'fill-weiss',
    rille: 'stroke-zypresse',
    dunkel: true,
  },
  koralle: {
    flaeche: 'bg-minze text-tinte',
    stein: 'tesbih-koralle',
    schatten: 'fill-tinte',
    stern: 'fill-lampe',
    faden: 'stroke-tinte',
    quaste: 'fill-tinte',
    rille: 'stroke-weiss',
    dunkel: false,
  },
  tuerkis: {
    flaeche: 'bg-gruen-950 text-weiss',
    stein: 'tesbih-tuerkis',
    schatten: 'fill-tuerkis',
    stern: 'fill-weiss',
    faden: 'stroke-gold',
    quaste: 'fill-gold',
    rille: 'stroke-gold-tief',
    dunkel: true,
  },
  kobalt: {
    flaeche: 'bg-gold text-tinte',
    stein: 'tesbih-kobalt',
    schatten: 'fill-tinte',
    stern: 'fill-tuerkis-hell',
    faden: 'stroke-tinte',
    quaste: 'fill-tinte',
    rille: 'stroke-weiss',
    dunkel: false,
  },
};

const KERBE = stern(8, 18, 13.5);

/** Glanz des Steins: hell, wo das Licht hineinfällt, tief in der Mitte, am fernen Rand wieder hell. `id` je Bild eigen. */
export function Stein({ id }: { id: string }) {
  return (
    <radialGradient id={id} cx=".34" cy=".3" r=".8">
      <stop offset="0" style={{ stopColor: 'var(--stein-hell)' }} />
      <stop offset=".34" style={{ stopColor: 'var(--stein)' }} />
      <stop offset=".78" style={{ stopColor: 'var(--stein-tief)' }} />
      <stop offset="1" style={{ stopColor: 'var(--stein)' }} />
    </radialGradient>
  );
}

/** Eine Perle um den Nullpunkt, Radius 33,5: Schatten, Stein, eingelegter Stern mit Bohrung, Lichtpunkt oben links. */
export function Perle({ farbe, stein, gegen }: { farbe: Farbe; stein: string; gegen?: string }) {
  const b = BUEHNE[farbe];
  const fest = { className: klassen(gegen && 'tesbih-teil'), style: { transform: gegen } };
  return (
    <>
      <circle r="33.5" className={b.schatten} />
      <g {...fest}>
        <circle cx="-2.5" cy="-3.5" r="29.5" fill={`url(#${stein})`} />
      </g>
      <path d={KERBE} className={b.stern} />
      <circle r="5.5" className={b.schatten} />
      <g {...fest}>
        <ellipse cx="-16" cy="-19.5" rx="7" ry="4" transform="rotate(-40 -16 -19.5)" className="fill-weiss" />
      </g>
    </>
  );
}
