import type { SVGProps } from 'react';

/**
 * Ladezeichen (ADR 0055): zwei Quadrate, eines steht, eines dreht sich – alle 45° werden sie zum achtzackigen Stern, wie beim
 * Häkchen (`gestaltung/bedienung.css`). Mit reduzierter Bewegung steht der Stern. Maße wie die Symbole von lucide-react,
 * der Text daneben sagt, was lädt.
 */
export function LadeStern({ className, ...rest }: SVGProps<SVGSVGElement>) {
  const quadrat = <path d="M5.5 5.5h13v13h-13z" />;
  return (
    <svg
      aria-hidden
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinejoin="round"
      className={className}
      {...rest}
    >
      {quadrat}
      <g className="origin-center rotate-45 motion-safe:animate-spin motion-safe:[animation-duration:2.4s]">{quadrat}</g>
    </svg>
  );
}
