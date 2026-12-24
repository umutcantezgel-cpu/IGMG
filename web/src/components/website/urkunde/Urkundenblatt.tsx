import type { CSSProperties } from 'react';
import { Fliese, type FliesenTon } from '@/components/website/ornament/Fliese';
import { klassen } from '@/lib/klassen';

export const ANLAESSE = ['elifbe', 'koran', 'hatim', 'eigen'] as const;
export type Anlass = (typeof ANLAESSE)[number];

/** Glasur und Wort im Stern je Anlass; die Wörter sind gewöhnliche Wörter („Koran“, „Hatim“, „gut gemacht“), kein Vers. */
const BILD: Record<Anlass, { flaeche: string; ton: FliesenTon; wort: string; mass: string }> = {
  elifbe: { flaeche: 'bg-salbei', ton: 'salbei', wort: 'ا ب ت', mass: 'text-[length:6cqi]' },
  koran: { flaeche: 'bg-zypresse', ton: 'zypresse', wort: 'قرآن', mass: 'text-[length:8cqi]' },
  hatim: { flaeche: 'bg-gruen-950', ton: 'nacht', wort: 'ختم', mass: 'text-[length:9cqi]' },
  eigen: { flaeche: 'bg-koralle', ton: 'koralle', wort: 'أحسنت', mass: 'text-[length:6.5cqi]' },
};

/** Schriftgröße des Namens in Hundertsteln der Blattbreite: kurze Namen riesig, lange noch einzeilig. */
const namensmass = (name: string) => Math.min(12, 122 / Math.max(name.length, 1));

/**
 * Urkunde als ein Blatt A4 (ADR 0055): oben die Fliese, die aus dem Namen entsteht – jede Urkunde sieht anders aus –, im
 * Stern das Wort zum Anlass, darunter Name, Satz und Unterschrift. Alle Maße in `cqi` der Blattbreite, damit Vorschau und
 * Druck gleich aussehen; das Blatt ist auch nachts weiß wie gedruckt. Ohne Namen, Datum oder Lehrkraft bleiben Linien zum Ausfüllen von Hand.
 */
export function Urkundenblatt({
  anlass,
  name,
  satz,
  datum,
  lehrkraft,
  texte,
  druck = false,
}: {
  anlass: Anlass;
  name: string;
  satz: string;
  datum: string;
  lehrkraft: string;
  texte: { titel: string; glueckwunsch: string; datum: string; lehrkraft: string; marke: string };
  /** Dieses Blatt wird gedruckt, der Rest der Seite nicht */
  druck?: boolean;
}) {
  const b = BILD[anlass];
  return (
    <div data-taglicht data-druckbild={druck ? 'urkunde' : undefined} className="@container w-full bg-weiss text-tinte">
      <div className="relative flex aspect-[210/297] flex-col items-center overflow-clip text-center">
        <div className={klassen('relative w-full shrink-0 basis-[31%] border-b-[length:1cqi] border-gold', b.flaeche)}>
          <Fliese kennung={`urkunde-${anlass}-${name || 'IGMG'}`} ton={b.ton} className="absolute inset-0 size-full" />
        </div>
        <div className="relative z-10 -mt-[20cqi] grid size-[38cqi] shrink-0 place-items-center bg-weiss sternform">
          <div className="grid size-[35cqi] place-items-center bg-gold sternform">
            <div className={klassen('grid size-[31cqi] place-items-center text-weiss sternform', b.flaeche)}>
              <span lang="ar" dir="rtl" aria-hidden="true" className={klassen('font-kufi leading-none font-bold', b.mass)}>
                {b.wort}
              </span>
            </div>
          </div>
        </div>
        <div className="flex w-full grow flex-col items-center px-[8cqi] pt-[2cqi]">
          <p className="font-display text-[length:7cqi] leading-none font-bold">{texte.titel}</p>
          <p
            className="mt-[4cqi] flex min-h-[17cqi] w-full items-end justify-center border-b-[length:0.35cqi] border-tinte pb-[2cqi] font-display text-[length:calc(var(--mass)*1cqi)] leading-[1.05] font-extrabold whitespace-nowrap"
            style={{ '--mass': namensmass(name) } as CSSProperties}
          >
            {name || '\u00a0'}
          </p>
          <p className="mt-[4cqi] min-h-[9cqi] max-w-[78cqi] text-[length:3.6cqi] leading-[1.25] font-bold text-balance">
            {satz || '\u00a0'}
          </p>
          <p className="mt-[3cqi] text-[length:3cqi] leading-tight">{texte.glueckwunsch}</p>
          <div className="mt-auto grid w-full grid-cols-2 gap-[8cqi] pb-[5cqi] text-left text-[length:2.2cqi] leading-tight">
            {[
              { wert: datum, name: texte.datum },
              { wert: lehrkraft, name: texte.lehrkraft },
            ].map((z) => (
              <p key={z.name} className="flex flex-col">
                <span className="min-h-[4.6cqi] text-[length:2.8cqi] font-bold">{z.wert || '\u00a0'}</span>
                <span className="border-t-[length:0.25cqi] border-tinte pt-[1cqi]">{z.name}</span>
              </p>
            ))}
          </div>
        </div>
        <p
          className={klassen(
            'flex w-full shrink-0 basis-[5%] items-center justify-center font-display text-[length:3cqi] leading-none font-bold text-weiss',
            b.flaeche,
          )}
        >
          {texte.marke}
        </p>
      </div>
    </div>
  );
}
