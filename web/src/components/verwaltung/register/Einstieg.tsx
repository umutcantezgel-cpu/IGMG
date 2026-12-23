import type { LucideIcon } from 'lucide-react';
import NextLink from 'next/link';
import { Button } from '@/components/ui/button';
import { Fliese } from '@/components/website/ornament/Fliese';

/** Band zu einem großen Werkzeug des Bereichs (Schülertabelle, Lehrplan-Planer): Fliese, ein Satz, ein goldener Knopf. */
export function Einstieg({
  id,
  titel,
  text,
  href,
  knopf,
  symbol: Symbol,
}: {
  id: string;
  titel: string;
  text: string;
  href: string;
  knopf: string;
  symbol: LucideIcon;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid bg-gruen-950 text-weiss sm:grid-cols-[10rem_minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,1fr)]"
    >
      <span aria-hidden className="relative block min-h-20 overflow-hidden">
        <Fliese kennung={id} className="absolute inset-0 size-full" />
      </span>
      <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between md:gap-8 md:p-6">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={id} className="text-24 font-bold">
            {titel}
          </h2>
          <p className="max-w-text text-16 text-gruen-100">{text}</p>
        </div>
        <Button asChild className="shrink-0 self-start bg-gold text-gruen-950 hover:bg-lampe hover:text-gruen-950 md:self-center">
          <NextLink href={href}>
            <Symbol aria-hidden />
            {knopf}
          </NextLink>
        </Button>
      </div>
    </section>
  );
}
