import type { ReactNode } from 'react';
import { Himmel } from '../ornament/Himmel';

/**
 * Bühne der Zustandsseiten (nicht gefunden, offline; ADR 0055): der Fliesenhimmel der laufenden Zeit über die ganze Höhe,
 * links Titel, Satz und die nächsten Schritte. `luecke`: In der Wand fehlt eine Fliese, sie liegt daneben.
 */
export function Zustandsbuehne({
  kennung,
  titel,
  text,
  luecke = false,
  children,
}: {
  kennung?: string;
  titel: string;
  text: string;
  luecke?: boolean;
  children?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-clip bg-licht-1 text-licht-text">
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-licht-1 to-licht-2 max-md:to-licht-1" />
      <Himmel
        id="zustand"
        reihen={[1, 3, 5, 7]}
        sonne={luecke ? 'fehlt' : true}
        kante="var(--color-papier)"
        auslauf="md:himmel-auslauf-links max-md:himmel-auslauf"
        className="-z-10 max-md:top-auto max-md:h-80"
      />
      <div className="mx-auto flex min-h-[min(40rem,78svh)] max-w-(--container-inhalt) flex-col gap-6 px-4 pt-10 pb-80 md:justify-center md:px-8 md:py-24 wand:min-h-[78svh]">
        <div className="flex max-w-[44rem] flex-col items-start gap-5 md:max-w-[58%]">
          {kennung ? <p className="text-20 font-bold text-licht-text-2">{kennung}</p> : null}
          <h1 className="text-ziffer leading-none font-bold text-balance">{titel}</h1>
          <p className="max-w-text text-20 leading-einleitung text-pretty md:text-24 md:leading-snug">{text}</p>
          {children ? <div className="flex flex-wrap gap-3 pt-2 max-md:w-full max-md:flex-col">{children}</div> : null}
        </div>
      </div>
    </section>
  );
}
