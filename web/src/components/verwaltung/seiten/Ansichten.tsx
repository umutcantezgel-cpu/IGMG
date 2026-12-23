import NextLink from 'next/link';
import { cn } from '@/lib/utils';

/** Umschalter zwischen Ansichten einer Verwaltungsseite (z. B. Aktuell/Papierkorb, Kopf-/Fußmenü) als Linkliste. */
export function Ansichten({
  label,
  eintraege,
}: {
  label: string;
  eintraege: { schluessel: string; label: string; href: string; aktiv: boolean }[];
}) {
  return (
    <nav aria-label={label} className="relative max-md:-mx-4 max-md:overflow-x-auto max-md:px-4 max-md:py-1">
      <ul className="flex gap-2 max-md:w-max md:flex-wrap">
        {eintraege.map((v) => (
          <li key={v.schluessel}>
            <NextLink
              href={v.href}
              aria-current={v.aktiv ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-12 items-center rounded-pill border-2 px-4 font-bold whitespace-nowrap no-underline',
                v.aktiv
                  ? 'border-gruen-950 bg-gruen-950 text-weiss hover:text-weiss'
                  : 'border-rand bg-weiss text-tinte hover:bg-gruen-50 hover:text-tinte',
              )}
            >
              {v.label}
            </NextLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const PILLE = 'inline-flex items-center rounded-pill px-3 py-0.5 text-16 font-bold whitespace-nowrap';
