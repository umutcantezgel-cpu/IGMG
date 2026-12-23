import { Check, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type Regel = 'frei' | 'wort' | 'eins' | 'gold';

const muster = (id: string) => ({ backgroundImage: `url(/gestaltung/muster-${id}.svg)` });
/** Textzeilen als Balken: Das Bild zeigt den Aufbau, keinen echten (und schon gar keinen heiligen) Text. */
const zeilen = (klasse: string, breiten = ['w-full', 'w-11/12', 'w-4/5']) => (
  <span className="flex w-full flex-col items-end gap-2.5">
    {breiten.map((b) => (
      <span key={b} className={cn('block h-3 rounded-pill', b, klasse)} />
    ))}
  </span>
);

const BILDER: Record<Regel, { ja: ReactNode; nein: ReactNode }> = {
  frei: {
    ja: (
      <span className="flex size-full bg-size-[7rem] p-5" style={muster('flechtband')}>
        <span className="flex size-full items-center bg-papier p-4">{zeilen('bg-tinte')}</span>
      </span>
    ),
    nein: (
      <span className="flex size-full items-center bg-size-[7rem] p-9" style={muster('flechtband')}>
        {zeilen('bg-tinte')}
      </span>
    ),
  },
  wort: {
    ja: (
      <span className="flex size-full items-center justify-center bg-papier">
        <span className="flex aspect-3/4 h-4/5 items-center rounded-sm border-4 border-gold bg-weiss p-3">{zeilen('bg-tinte')}</span>
      </span>
    ),
    nein: (
      <span className="flex size-full flex-col justify-between bg-kobalt py-3">
        {[0, 1, 2, 3].map((n) => (
          <span key={n} className="flex gap-3 overflow-hidden">
            {[0, 1, 2, 3, 4].map((m) => (
              <span key={m} className="block h-3 w-14 shrink-0 rounded-pill bg-gold" />
            ))}
          </span>
        ))}
      </span>
    ),
  },
  eins: {
    ja: (
      <span className="grid size-full grid-cols-2">
        <span className="bg-size-[9rem]" style={muster('sternwand')} />
        <span className="flex items-center bg-tuerkis p-4">{zeilen('bg-weiss', ['w-full', 'w-4/5'])}</span>
      </span>
    ),
    nein: (
      <span className="grid size-full grid-cols-3">
        {['sternwand', 'zehnstern', 'flechtband'].map((m) => (
          <span key={m} className="bg-size-[6rem]" style={muster(m)} />
        ))}
      </span>
    ),
  },
  gold: {
    ja: (
      <span className="flex size-full flex-col justify-center gap-3 bg-papier p-6">
        <span className="block h-2 w-1/2 bg-gold" />
        {zeilen('bg-tinte')}
      </span>
    ),
    nein: <span className="flex size-full items-center bg-papier p-6">{zeilen('bg-gold')}</span>,
  },
};

/** Richtig und falsch nebeneinander, als Aufbau gezeichnet; die Regel selbst steht als Text darunter. */
export function Regelbild({ regel, ja, nein }: { regel: Regel; ja: string; nein: string }) {
  return (
    <div aria-hidden data-taglicht="" className="grid grid-cols-2 gap-3">
      {(['ja', 'nein'] as const).map((art) => (
        <div key={art} className="flex flex-col gap-2">
          <div className="aspect-4/3 overflow-clip rounded-lg">{BILDER[regel][art]}</div>
          <span className="flex items-center gap-2 text-18 font-bold text-weiss">
            {art === 'ja' ? <Check className="size-6 text-tuerkis-hell" /> : <X className="size-6 text-gold" />}
            {art === 'ja' ? ja : nein}
          </span>
        </div>
      ))}
    </div>
  );
}
