import '@/app/gestaltung/zelt.css';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { cn } from '@/lib/utils';
import type { Zeitraum } from '@/lib/termine/stand';
import { Terminstand } from './Terminstand';

export type Programmpunkt = Zeitraum & { zeit: string; text: string; lang?: string };

/** Ab so vielen Punkten wird aus der Liste eine Wand */
export const ZELT_AB = 3;
/** Länger als das: Das Feld bleibt ohne Bogen, damit der Text Platz hat */
const LANG = 90;

/** Felder nebeneinander: bis fünf in einer Reihe, sonst Reihen zu dritt oder zu viert */
const spaltenFuer = (anzahl: number) => (anzahl <= 5 ? anzahl : anzahl % 4 === 0 || anzahl % 3 !== 0 ? 4 : 3);

async function Uhrzeit({ zeit }: { zeit: string }) {
  const t = await getTranslations('veranstaltung');
  const satz = t('uhrPrefix', { zeit });
  return (
    <time dateTime={zeit} className="zelt-zeit zeit">
      {satz.startsWith(zeit) ? (
        <>
          {zeit}
          <small>{satz.slice(zeit.length)}</small>
        </>
      ) : (
        satz
      )}
    </time>
  );
}

/**
 * Programm einer Veranstaltung als Zeltwand (Welle 19, A12). Vorbild sind die osmanischen Prunkzelte: außen glattes Tuch, innen eine
 * Reihe geschmückter Felder. Jeder Programmpunkt ist ein Feld; beim Hereinrollen rollt die Außenseite hoch und bleibt als
 * festgebundene Rolle oben stehen. Trägt die Eintrittskarte schon eine Nische, haben die Felder statt des Bogens einen Zinnensaum
 * (ein Bogen je Seite). Am Tag selbst steht das laufende Feld im Lampenlicht.
 */
export async function Zeltwand({ punkte, bogen }: { punkte: readonly Programmpunkt[]; bogen: boolean }) {
  const [t, tz] = await Promise.all([getTranslations('veranstaltung'), getTranslations('zelt')]);
  const spalten = spaltenFuer(punkte.length);
  const worte = { laeuft: tz('laeuft'), begonnen: tz('begonnen') };
  return (
    <section aria-labelledby="ev-programm" data-dunkel="" className="relative overflow-clip bg-gruen-950 text-weiss">
      <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
        <h2 id="ev-programm" className="text-display-2 font-bold">
          {t('programm')}
        </h2>
        <div className="relative mt-6 md:mt-10">
          <Gitter art="acht" groesse={96} winkel={67.5} strich={1.5} className="absolute inset-0 size-full text-gold opacity-60" />
          <ol className="zelt-wand" style={{ '--spalten': spalten } as CSSProperties}>
            {punkte.map((p, i) => (
              <li
                key={i}
                data-form={bogen && p.text.length <= LANG ? 'bogen' : 'saum'}
                className="zelt-feld"
                style={{ '--n': i % spalten } as CSSProperties}
              >
                <div className="zelt-innen">
                  <span aria-hidden className={cn('zelt-tuch', bogen && p.text.length <= LANG && 'bogenform')} />
                  <Uhrzeit zeit={p.zeit} />
                  <span lang={p.lang} className="zelt-text">
                    {p.text}
                  </span>
                  <Terminstand von={p.von} bis={p.bis} worte={worte} />
                </div>
                <span aria-hidden className="zelt-plane" />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Ein oder zwei Punkte bleiben eine schlichte Liste neben der Anmeldung. */
export async function Programmliste({ punkte }: { punkte: readonly Programmpunkt[] }) {
  const [t, tz] = await Promise.all([getTranslations('veranstaltung'), getTranslations('zelt')]);
  return (
    <section aria-labelledby="ev-programm" className="flex flex-col gap-6">
      <h2 id="ev-programm" className="text-display-2 font-bold">
        {t('programm')}
      </h2>
      <ol className="border-b-2 border-tinte">
        {punkte.map((p, i) => (
          <li key={i} className="grid items-baseline gap-x-8 gap-y-1 border-t-2 border-tinte py-4 md:grid-cols-[10rem_minmax(0,1fr)]">
            <span className="zeit text-30 leading-tight whitespace-nowrap">{t('uhrPrefix', { zeit: p.zeit })}</span>
            <span className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <span lang={p.lang}>{p.text}</span>
              <Terminstand von={p.von} bis={p.bis} worte={{ laeuft: tz('laeuft'), begonnen: tz('begonnen') }} />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
