import '@/app/gestaltung/hifzband.css';
import { ChevronDown } from 'lucide-react';
import type { Versspanne } from '@/lib/lernen/hifz';
import { Hifzfaden } from './Hifzfaden';

/** `stand`: „Vers 1–4 von 7“, `tag`: „Do., 17.12.“ */
export type Hifzzeile = { nr: number; name: string; verse: number; stuecke: readonly Versspanne[]; stand: string; tag: string };

/** Dasselbe Band wie bei der Lehrkraft, zum Ansehen: je Sure eine Zeile, die jüngste zuerst. Nach drei Zeilen klappt der Rest auf. */
export function Hifzblatt({ zeilen, weitereText }: { zeilen: readonly Hifzzeile[]; weitereText: string }) {
  const rest = zeilen.slice(3);
  return (
    <div data-taglicht="" className="hifz-blatt">
      <Zeilen zeilen={zeilen.slice(0, 3)} />
      {rest.length ? (
        <details>
          <summary className="klappzeile">
            <span className="col-span-2 font-bold">{weitereText}</span>
            <ChevronDown aria-hidden className="klapppfeil" />
          </summary>
          <Zeilen zeilen={rest} />
        </details>
      ) : null}
    </div>
  );
}

function Zeilen({ zeilen }: { zeilen: readonly Hifzzeile[] }) {
  return (
    <ul>
      {zeilen.map((z) => (
        <li key={z.nr}>
          <p className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="font-display text-20 font-bold">{z.name}</span>
            <span className="text-16 text-minze">
              {z.stand} · {z.tag}
            </span>
          </p>
          <Hifzfaden verse={z.verse} stuecke={z.stuecke} />
        </li>
      ))}
    </ul>
  );
}
