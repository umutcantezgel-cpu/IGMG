import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Rosette } from '@/components/website/ornament/Rosette';
import { StufenStern } from '@/components/website/ornament/StufenStern';
import { VORLAGEN, type OrnamentArt } from '@/lib/ornament/geometrie';
import { Abschnitt } from './Abschnitt';

/** Muster in der Reihenfolge ihrer Ruhe: vom stillen Netz zur reichen Rosette */
const RUHIG: readonly OrnamentArt[] = ['vier', 'acht', 'zwoelf'];
const MUSTER: readonly OrnamentArt[] = [...RUHIG, ...(Object.keys(VORLAGEN) as OrnamentArt[]).filter((a) => !RUHIG.includes(a))];
/** Beispielkennungen: jede ergibt für immer dieselbe Fliese */
const KENNUNGEN = ['tag-der-offenen-moschee', 'sommerschule', 'elifbe', 'jugendabend', 'kermes', 'bibliothek'] as const;

/** Ornamente (ADR 0055): Gitter, Fliese aus einer Kennung, Rosette und Stern – alles berechnet, kein Bild. */
export async function Ornamente() {
  const t = await getTranslations('verwaltung.styleguide');
  return (
    <Abschnitt id="ornament" titel={t('ornament.titel')} einleitung={t('ornament.einleitung')}>
      <Teil titel={t('ornament.gitter')} text={t('ornament.gitterText')}>
        <ul className="grid grid-cols-2 gap-1 md:grid-cols-3 xl:grid-cols-4">
          {MUSTER.map((art) => (
            <li key={art} className="relative isolate flex min-h-44 items-end overflow-clip bg-gruen-950 p-3">
              <Gitter
                art={art}
                groesse={Math.round(30 * VORLAGEN[art].w)}
                strich={1.2}
                className="absolute inset-0 -z-10 size-full text-gold"
              />
              <code className="rounded-sm bg-gruen-950 px-2 py-0.5 font-mono text-16 text-weiss">{art}</code>
            </li>
          ))}
        </ul>
      </Teil>
      <Teil titel={t('ornament.fliese')} text={t('ornament.flieseText')}>
        <ul className="grid grid-cols-2 gap-1 md:grid-cols-3">
          {KENNUNGEN.map((k) => (
            <li key={k} className="flex flex-col gap-2 pb-4">
              <Fliese kennung={k} className="aspect-4/3 w-full" />
              <code className="font-mono text-16 break-all">{k}</code>
            </li>
          ))}
        </ul>
      </Teil>
      <Teil titel={t('ornament.stern')} text={t('ornament.sternText')}>
        <div className="flex flex-wrap items-center gap-6">
          {[1, 2, 3, 4, 5].map((nr) => (
            <StufenStern key={nr} nr={nr} className="size-16 text-24" />
          ))}
          <StufenStern nr={6} offen className="size-16 text-24" />
          <span className="flex size-32 items-center justify-center bg-gruen-950 text-gold">
            <Rosette zacken={12} className="size-28" />
          </span>
        </div>
      </Teil>
      <p className="max-w-text border-t-2 border-tinte pt-4 text-18">{t('ornament.regel')}</p>
    </Abschnitt>
  );
}

function Teil({ titel, text, children }: { titel: string; text: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-24">{titel}</h3>
      <p className="max-w-text text-tinte-2">{text}</p>
      {children}
    </div>
  );
}
