import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import type { EingangArt } from '@/lib/eingaenge/arten';
import { ART_FARBE, Umschlag } from './Umschlag';
import '@/app/gestaltung/naechster-brief.css';

/**
 * Der nächste Brief liegt schon da (Welle 27): Nach „Erledigt“ taucht der gelesene Brief ins Fach, und der Umschlag, der am längsten
 * wartet, schaut hervor – beschriftet nur mit Art und Zeit (keine Personendaten, G-07). Liegt nichts Neues mehr da, führt der Griff
 * zurück zu den Fächern.
 */
export function NaechsterBrief({
  von,
  brief,
  texte,
}: {
  /** Art des Briefs, der gerade offen liegt */
  von: EingangArt;
  brief: { id: string; art: EingangArt; zusatz: string; noch: string | null } | null;
  texte: { naechster: string; leer: string; leerWeg: string };
}) {
  return (
    <NextLink
      href={brief ? `/verwaltung/eingaenge/${brief.id}` : '/verwaltung/eingaenge'}
      data-leer={brief ? undefined : ''}
      className="brieffach druck"
    >
      <span aria-hidden className="brieffach-schlitz">
        <span className="brieffach-alt">
          <Umschlag neu={false} fuellung={ART_FARBE[von].fuellung} />
        </span>
        {brief ? (
          <span className="brieffach-neu">
            <Umschlag neu fuellung={ART_FARBE[brief.art].fuellung} />
          </span>
        ) : null}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-18 leading-tight font-bold">{brief ? texte.naechster : texte.leer}</span>
        <span className="text-16 leading-tight">{brief ? brief.zusatz : texte.leerWeg}</span>
      </span>
      {brief?.noch ? <span className="brieffach-noch">{brief.noch}</span> : null}
      <ArrowRight aria-hidden className="size-5 shrink-0" />
    </NextLink>
  );
}
