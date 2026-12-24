import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { Fliese } from '@/components/website/ornament/Fliese';
import { cn } from '@/lib/utils';

export type Karteireiter = { schluessel: string; label: string; href: string; aktiv: boolean; ton: string };
export type Karteikarte = { id: string; name: string; zeile: string; href: string; angaben: ReactNode; seit: string };

/**
 * Karteikasten (ADR 0055): Die Reiter oben wählen die Kontoart, darunter stehen die Karten nach Anfangsbuchstaben – wie in
 * einem Zettelkasten findet man eine Person über ihren Buchstaben. Jede Karte trägt die Fliese, die das Konto auch in
 * „Mein Bereich“ hat. Eine Zeile je Konto, auch am Telefon.
 */
export function Kartei({
  titel,
  reiter,
  kopf,
  karten,
  leer,
}: {
  titel: string;
  reiter: Karteireiter[];
  kopf: ReactNode;
  karten: Karteikarte[];
  leer: ReactNode;
}) {
  const aktiv = reiter.find((r) => r.aktiv);
  const gruppen = new Map<string, Karteikarte[]>();
  for (const k of karten) {
    const buchstabe = (k.name.trim()[0] ?? '–').normalize('NFD')[0].toLocaleUpperCase('de');
    gruppen.set(buchstabe, [...(gruppen.get(buchstabe) ?? []), k]);
  }
  return (
    <div className="max-md:-mx-4">
      <nav aria-label={titel} className="relative max-md:overflow-x-auto max-md:px-4">
        <ul className="flex items-end gap-1 max-md:w-max">
          {reiter.map((r) => (
            <li key={r.schluessel}>
              <NextLink
                href={r.href}
                scroll={false}
                aria-current={r.aktiv ? 'page' : undefined}
                className={cn(
                  'inline-flex items-center px-4 font-bold whitespace-nowrap no-underline -outline-offset-4 outline-current [clip-path:polygon(0.75rem_0,calc(100%-0.75rem)_0,100%_100%,0_100%)] md:px-6',
                  r.ton,
                  r.aktiv ? 'min-h-15 text-20' : 'min-h-12 text-18 hover:min-h-13',
                )}
              >
                {r.label}
              </NextLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className={cn('h-3', aktiv?.ton)} />
      <div className="bg-weiss px-4 pt-4 pb-6 shadow-s2 md:px-8 md:pt-6">
        {kopf}
        {karten.length === 0
          ? leer
          : [...gruppen].map(([buchstabe, liste]) => (
              <section
                key={buchstabe}
                aria-label={buchstabe}
                className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 border-t-2 border-tinte md:grid-cols-[5rem_minmax(0,1fr)] md:gap-x-6"
              >
                <span aria-hidden className="sticky top-3 self-start pt-3 zeit text-36 leading-none text-gruen-800 md:text-anzeige-64">
                  {buchstabe}
                </span>
                <ul>
                  {liste.map((k, i) => (
                    <li
                      key={k.id}
                      className={cn(
                        'group relative grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3 md:grid-cols-[4rem_minmax(0,5fr)_minmax(0,4fr)_auto_auto] md:gap-x-5',
                        i > 0 && 'border-t border-rand',
                      )}
                    >
                      <span aria-hidden className="relative aspect-square overflow-clip">
                        <Fliese kennung={`konto-${k.id}`} className="absolute inset-0 size-full" />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <NextLink
                          href={k.href}
                          className="text-20 leading-tight font-bold break-words text-tinte no-underline group-hover:underline after:absolute after:inset-0"
                        >
                          {k.name}
                        </NextLink>
                        <span className="text-16 leading-snug wrap-anywhere text-tinte-2">
                          {k.zeile.split(/(?<=@)|(?=\.)/).map((teil, n) => (
                            // Lange Adressen brechen am @ und vor dem Punkt, nicht mitten im Wort
                            <Fragment key={n}>
                              {n ? <wbr /> : null}
                              {teil}
                            </Fragment>
                          ))}
                        </span>
                      </span>
                      <span className="flex flex-wrap gap-1.5 max-md:col-span-2 max-md:col-start-2">{k.angaben}</span>
                      <span className="text-16 whitespace-nowrap text-tinte-2 max-md:hidden">{k.seit}</span>
                      <ArrowRight
                        aria-hidden
                        className="size-6 motion-safe:transition-transform motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-1 max-md:col-start-3 max-md:row-start-1"
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
      </div>
    </div>
  );
}
