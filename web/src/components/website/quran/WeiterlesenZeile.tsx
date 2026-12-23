'use client';

import { ArrowRight, Bookmark } from 'lucide-react';
import Link from 'next/link';
import { type StellenAngaben, useStellen } from './stellen';

/**
 * „Weiterlesen“ am Telefon (ADR 0055, Welle 17): eine flache Karte gleich unter der Einleitung, vor dem Pfeilerbild. Sie steht immer
 * dort und ist immer gleich hoch – ohne gemerkte Stelle beginnt sie bei der ersten Sure –, damit beim Laden nichts springt. Ein
 * gesetztes Lesezeichen hängt als goldenes Band daneben. Ab 48rem steht dafür die große Platte neben der Suche (`Weiterlesen`).
 */
export function WeiterlesenZeile({
  titel,
  lesezeichen,
  ...angaben
}: StellenAngaben & {
  titel: string;
  /** Zugänglicher Name des Lesezeichens („Ihr Lesezeichen“) */
  lesezeichen: string;
}) {
  const { weiter, zeichen } = useStellen(angaben);
  const da = weiter ?? {
    name: angaben.namen[0],
    zeile: angaben.texte.stelle.replace('{sure}', '1').replace('{vers}', '1'),
    ziel: angaben.pfadSure.replace('__s__', '1'),
  };
  return (
    <div className="weiterzeile">
      <Link href={da.ziel} prefetch={false} className="weiterzeile-weg">
        <span className="weiterzeile-text">
          <span className="text-16 leading-tight">{titel}</span>
          <span className="weiterzeile-name">{da.name}</span>
          <span className="zeit text-16 leading-tight">{da.zeile}</span>
        </span>
        <span aria-hidden className="weiterzeile-pfeil">
          <ArrowRight className="size-6" />
        </span>
      </Link>
      {zeichen ? (
        <Link
          href={zeichen.ziel}
          prefetch={false}
          aria-label={`${lesezeichen}: ${zeichen.name} · ${zeichen.zeile}`}
          className="weiterzeile-band"
        >
          <Bookmark aria-hidden className="size-6" />
        </Link>
      ) : null}
    </div>
  );
}
