'use client';

import '@/app/gestaltung/tafel.css';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { Gedeck, Tafelplatz, Tafeltuch, Tischkarte } from '@/components/ehrenamt/Tafelteile';
import type { Speise } from '@/lib/ehrenamt/symbole';
import { klassen } from '@/lib/klassen';
import { type Lage, useZusage, Zusagemeldung, type Zusageworte } from './Zusage';

export type Tafelworte = Zusageworte & Record<'bringe' | 'dochNicht' | 'sie' | 'gedeckt', string>;

type Speiseplatz = {
  /** Kennung des Dienstes */
  id: string;
  speise: Speise;
  name: string;
  teller: number;
  /** Teller, die andere übernommen haben */
  andere: number;
  dabei: boolean;
  /** „2 fehlen noch“, gezählt ohne die eigene Zusage */
  frei: string;
};
type Rahmen = {
  lage: Lage;
  /** beginnt in weniger als einem Tag */
  bald: boolean;
  /** Auf der ganzen Tafel ist kein Teller mehr frei */
  gedeckt: boolean;
  kontakt: string;
  worte: Tafelworte;
};

/** Zuerst, was man selbst mitbringt, dann, was noch fehlt; das Vergebene liegt am Ende */
const rang = (p: Speiseplatz) => (p.dabei ? 0 : p.teller > p.andere ? 1 : 2);

/** Der gedeckte Tisch einer Tafel. Die Reihenfolge vom Öffnen der Seite bleibt, damit nach einem Tipp nichts unter dem Finger wegrückt. */
export function Tisch({ plaetze, ...rahmen }: Rahmen & { plaetze: readonly Speiseplatz[] }) {
  const [folge] = useState(() => plaetze.toSorted((a, b) => rang(a) - rang(b)).map((p) => p.id));
  const nr = (p: Speiseplatz) => (folge.includes(p.id) ? folge.indexOf(p.id) : folge.length);
  return (
    <Tafeltuch data-dicht="fertig">
      {plaetze
        .toSorted((a, b) => nr(a) - nr(b))
        .map((p) => (
          <Platz key={p.id} {...p} {...rahmen} />
        ))}
    </Tafeltuch>
  );
}

/**
 * Eine Speise auf der Tafel: ihre Teller, die Tischkarte und der eine Knopf. Mit dem Tipp steht der eigene Teller schon da
 * (`Zusage.tsx`). Auch die leeren Teller lassen sich antippen: Unter der Karte liegt ein Knopf über dem ganzen Platz; für Tastatur
 * und Vorlesen gibt es den sichtbaren.
 */
function Platz({ id, speise, name, teller, andere, dabei, frei, lage, bald, gedeckt, kontakt, worte }: Speiseplatz & Rahmen) {
  const platz = teller > andere;
  const { formular, laeuft, drin, frisch, faelltAus, schaltbar, satz, hinweis, knopf, stand, meldung } = useZusage({
    dabei,
    platz,
    lage,
    frei,
    worte,
  });
  const kennung = `bringt-${id}`;
  const da = !faelltAus && !drin && !platz;
  return (
    <Tafelplatz className={schaltbar ? undefined : 'tafel-fertig'}>
      <Gedeck speise={speise} teller={teller} vergeben={andere} eigener={drin ? worte.sie : undefined} />
      {schaltbar && !drin ? (
        <button
          type="submit"
          form={kennung}
          name="will"
          value="zu"
          tabIndex={-1}
          aria-hidden="true"
          className="tafel-tippen tafel-bringt print:hidden"
        />
      ) : null}
      <Tischkarte className="flex flex-col">
        <div
          className={klassen(
            'flex gap-x-3',
            da
              ? 'flex-col md:flex-row md:flex-wrap md:items-center md:justify-between'
              : 'flex-wrap items-center justify-between lg:flex-col lg:items-start',
          )}
        >
          <h3 className={klassen('leading-tight font-bold hyphens-auto', schaltbar ? 'text-24' : 'text-20 md:text-24')}>{name}</h3>
          <p
            ref={stand}
            role="status"
            tabIndex={-1}
            className={klassen('flex items-center gap-1.5 text-18 leading-snug outline-offset-4', (drin || da) && 'font-bold')}
          >
            {(drin || da) && !faelltAus ? <Check aria-hidden strokeWidth={3} className="size-5 shrink-0" /> : null}
            {satz}
          </p>
        </div>
        <form id={kennung} {...formular} className={schaltbar ? 'mt-auto pt-2.5' : undefined}>
          <input type="hidden" name="dienstId" value={id} />
          {schaltbar ? (
            <button
              ref={knopf}
              type="submit"
              name="will"
              value={drin ? 'ab' : 'zu'}
              aria-label={`${drin ? worte.dochNicht : worte.bringe}: ${name}`}
              aria-disabled={laeuft || undefined}
              className={klassen(
                'inline-flex min-h-14 w-full druck cursor-pointer items-center justify-center rounded-pill px-4 text-20 leading-tight font-bold transition-colors duration-(--dauer-rueckmeldung) print:hidden',
                drin ? 'border-2 border-tinte text-tinte hover:bg-sand' : 'tafel-bringt bg-gruen-950 text-weiss hover:bg-gruen-800',
              )}
            >
              {drin ? worte.dochNicht : worte.bringe}
            </button>
          ) : null}
        </form>
        <Zusagemeldung
          meldung={meldung}
          // Den letzten Teller hat diese Person hingestellt: Das sagt die Karte einmal, dort, wo sie gerade hinsieht
          hinweis={hinweis ?? (gedeckt && frisch && !laeuft ? worte.gedeckt : null)}
          bald={bald}
          kontakt={kontakt}
          worte={worte}
        />
      </Tischkarte>
    </Tafelplatz>
  );
}
