'use no memo';

import '@/app/gestaltung/ablegen.css';
import '@/app/gestaltung/werkstatt.css';
import { EllipsisVertical, Share, SquarePlus } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Gitter } from '../ornament/Gitter';
import { Ablegestreifen } from './Ablegestreifen';

/** Zwei gezeichnete Schritte eines Geräts: das Zeichen, wie es im Browser aussieht, darunter, was zu tun ist */
function Schritte({ geraet, schritte }: { geraet: string; schritte: { zeichen: ReactNode; text: string }[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h3 className="text-18 leading-tight font-bold">{geraet}</h3>
      <ol className="flex flex-col gap-3">
        {schritte.map(({ zeichen, text }) => (
          <li key={text} className="flex items-center gap-4">
            <span
              aria-hidden
              className="flex size-14 shrink-0 items-center justify-center rounded-md border-2 border-gruen-800 bg-weiss text-gruen-800 [&_svg]:size-7"
            >
              {zeichen}
            </span>
            <span className="text-18 leading-snug text-pretty md:text-20">{text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * „Auf das Telefon legen“ (Welle 20, D3), Streifen der Gebetszeiten: ein gezeichnetes Telefon, auf dem das Symbol liegt, das man
 * danach wirklich dort findet (`public/symbole`), daneben der Weg dahin.
 */
export async function AufsTelefon() {
  const t = await getTranslations('gebetszeiten.aufsTelefon');
  return (
    <Ablegestreifen
      texte={{ knopf: t('knopf'), fertig: t('fertig') }}
      kopf={
        <>
          <h2 id="aufs-telefon" className="text-display-2 font-bold text-balance">
            {t('titel')}
          </h2>
          <p className="max-w-text text-20 leading-snug text-pretty">{t('text')}</p>
        </>
      }
      schritte={{
        iphone: (
          <Schritte
            geraet="iPhone"
            schritte={[
              { zeichen: <Share />, text: t('iphone1') },
              { zeichen: <SquarePlus />, text: t('iphone2') },
            ]}
          />
        ),
        android: (
          <Schritte
            geraet="Android"
            schritte={[
              { zeichen: <EllipsisVertical />, text: t('android1') },
              { zeichen: <SquarePlus />, text: t('android2') },
            ]}
          />
        ),
      }}
      bild={
        <div aria-hidden className="ablegen-bild">
          <div data-geraet="telefon" data-taglicht className="geraet ablegen-geraet">
            <Gitter art="acht" winkel={67.5} groesse={92} strich={1.6} className="absolute inset-0 size-full text-gold/45" />
            <span className="ablegen-app">
              {/* eslint-disable-next-line @next/next/no-img-element -- 192 px großes Symbol der App, eine feste Datei */}
              <img src="/symbole/symbol-192.png" alt="" width={192} height={192} loading="lazy" decoding="async" />
              <span>IGMG Wetzlar</span>
            </span>
          </div>
        </div>
      }
    />
  );
}
