import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';
import { ErstesSichtbarwerden } from '@/components/website/ErstesSichtbarwerden';
import { Achtstern } from '@/components/website/Icons';
import { Text, textMitSprache } from '@/components/website/Text';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { ProjekteInhalt } from '@/lib/validierung/seiteninhalte/projekte';
import { brauchtRueckfall, sichtbareMeilensteine } from './hilfen';

/** Jahreszahl aus einer Datumsangabe wie „März 2024“; ohne Jahr leer */
function jahrAus(datum: string): string {
  return /(?:19|20)\d{2}/.exec(datum)?.[0] ?? '';
}

/**
 * Projektmeilensteine (ADR 0055, Sprungziel #meilensteine): die Erzählung des Baus auf tiefer Glasur über die ganze Breite.
 * Links haftet der Stand groß („6 von 6 …“), rechts läuft die goldene Linie durch alle Meilensteine; wo ein neues Jahr
 * beginnt, steht es riesig an der Linie, am Ende das Jahr der Fertigstellung (nur bei fertiggestelltem Projekt und gepflegtem
 * Jahr). Die Linie zieht sich beim ersten Sichtbarwerden (B-07/B-08, `ErstesSichtbarwerden`); hinter dem letzten erledigten
 * Meilenstein ist sie gestrichelt. Ohne Einträge entfällt der Abschnitt.
 * Sind alle erledigt, sagt der Stand „6 von 6“ schon alles – „Abgeschlossen“ steht dann nur für Screenreader (PR-5).
 * Platzhalter der Gemeinde „[…]“ erscheinen nicht: Ein Datum wie „[Datum]“ entfällt, ein Meilenstein ohne Titel ebenso.
 */
export async function Meilensteine({ inhalt, sprache }: { inhalt: ProjekteInhalt; sprache: Sprache }) {
  const t = await getTranslations('projekte');
  const tAllg = await getTranslations('allgemein');
  const liste = sichtbareMeilensteine(inhalt, sprache);
  if (liste.length === 0) return null;
  // Zuletzt erledigter Meilenstein (-1: keiner); der nächste offene trägt den vollen Stern
  const zuletzt = liste.reduce((bis, m, i) => (m.erledigt ? i : bis), -1);
  const alleErledigt = liste.every((m) => m.erledigt);
  const rueckfall = brauchtRueckfall(
    sprache,
    liste.flatMap((m) => [m.titel, m.beschreibung, m.datum]),
  );
  const ende = alleErledigt && inhalt.projekt.status === 'fertiggestellt' ? inhalt.projekt.fertigstellung : null;
  const daten = liste.map((m) => textMitSprache(m.datum, sprache, { platzhalter: true }));
  const jahre = daten.map((d) => jahrAus(d.text));
  // Ein Jahr steht nur dort, wo es gegenüber dem zuletzt genannten wechselt
  const jahrNeu = jahre.map((j, i) => (j && j !== jahre.slice(0, i).findLast(Boolean) ? j : ''));
  const stationen = liste.length + (ende === null ? 0 : 1);
  return (
    <section
      id="meilensteine"
      aria-labelledby="meilensteine-titel"
      className="relative isolate scroll-mt-24 overflow-clip bg-gruen-950 text-weiss"
    >
      <Gitter
        art="acht"
        groesse={220}
        winkel={67.5}
        strich={1.5}
        className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-20"
      />
      <div className="mx-auto grid max-w-(--container-inhalt) grid-cols-1 gap-x-16 gap-y-14 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex flex-col gap-5 self-start lg:sticky lg:top-28">
          <h2 id="meilensteine-titel" className="text-24 leading-tight font-bold text-balance hyphens-auto md:text-30 md:hyphens-manual">
            {t('bezeichnungen.meilensteine')}
          </h2>
          <p className="font-display text-36 leading-none font-bold text-balance text-gold md:text-display-2">
            {t('meilenstein.stand', { erledigt: liste.filter((m) => m.erledigt).length, gesamt: liste.length })}
          </p>
          {rueckfall ? <p className="text-18 text-gruen-100">{tAllg('nurDeutsch')}</p> : null}
        </div>
        <ErstesSichtbarwerden>
          <ol>
            {liste.map((m, i) => {
              const datum = daten[i]!;
              const letzte = i === stationen - 1;
              return (
                <li key={i} className={REIHE} style={{ '--i': i, '--n': stationen } as CSSProperties}>
                  <Marke
                    stand={m.erledigt ? 'erledigt' : i === zuletzt + 1 ? 'naechster' : 'offen'}
                    nummer={i + 1}
                    linie={letzte ? null : i < zuletzt || (i === zuletzt && ende !== null) ? 'voll' : 'offen'}
                    tief={jahrNeu[i] !== ''}
                  />
                  <div className={cn('flex min-w-0 flex-col gap-2', letzte ? null : 'pb-10 md:pb-14')}>
                    {/* Das Jahr steht groß, das ganze Datum darunter in der Zeile */}
                    {jahrNeu[i] ? (
                      <p aria-hidden className="mb-3 zeit text-buehne leading-none! font-bold text-gold">
                        {jahrNeu[i]}
                      </p>
                    ) : null}
                    <Text
                      feld={m.titel}
                      sprache={sprache}
                      als="h3"
                      className="text-30 leading-tight font-bold text-balance md:text-36"
                      platzhalter
                    />
                    <Text
                      feld={m.beschreibung}
                      sprache={sprache}
                      als="p"
                      className="max-w-text text-20 text-pretty text-gruen-100"
                      platzhalter
                    />
                    {datum.text ? (
                      <p lang={datum.lang} className="zeit text-20 text-gold">
                        {datum.text}
                      </p>
                    ) : null}
                    {m.erledigt && alleErledigt ? (
                      <span className="sr-only">{t('meilenstein.abgeschlossen')}</span>
                    ) : (
                      <span
                        className={cn(
                          'mt-1 inline-flex self-start rounded-pill px-3.5 py-0.5 text-16 font-bold',
                          m.erledigt ? 'bg-gold text-tinte' : 'border-2 border-dashed border-weiss',
                        )}
                      >
                        {m.erledigt ? t('meilenstein.abgeschlossen') : t('meilenstein.geplant')}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {ende === null ? null : (
            <div className={REIHE} style={{ '--i': stationen - 1, '--n': stationen } as CSSProperties}>
              <Marke stand="ziel" nummer={0} linie={null} tief />
              <p className="flex min-w-0 flex-col gap-3">
                <span className="zeit text-buehne leading-none! font-bold text-gold">{ende}</span>
                <span className="font-display text-30 leading-tight font-bold md:text-36">{t('bezeichnungen.fertigstellung')}</span>
              </p>
            </div>
          )}
        </ErstesSichtbarwerden>
      </div>
    </section>
  );
}

const REIHE = 'grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 md:grid-cols-[3.5rem_minmax(0,1fr)] md:gap-x-8';

/** Marke auf der Linie: Stern mit Haken (erledigt), voller Stern mit Ziffer (nächster), Umriss (offen); Bild (aria-hidden) */
function Marke({
  stand,
  nummer,
  linie,
  tief,
}: {
  stand: 'erledigt' | 'naechster' | 'offen' | 'ziel';
  nummer: number;
  /** Strecke bis zur nächsten Marke; null am Ende */
  linie: 'voll' | 'offen' | null;
  /** Neben einer großen Jahreszahl */
  tief: boolean;
}) {
  const offen = stand === 'offen';
  return (
    <div aria-hidden className="flex flex-col items-center">
      <span
        className={cn(
          'weg-punkt relative flex size-10 shrink-0 items-center justify-center md:size-12',
          tief && 'mt-1.5 md:mt-6 lg:mt-11',
          offen ? 'rounded-pill border-2 border-dashed border-weiss' : stand === 'ziel' ? 'text-weiss' : 'text-gold',
        )}
      >
        {offen ? null : <Achtstern viewBox="3.5 3.5 17 17" className="absolute inset-0 size-full" />}
        {stand === 'erledigt' || stand === 'ziel' ? (
          <Check className="relative size-5 text-tinte md:size-6" strokeWidth={3} />
        ) : (
          <span className={cn('relative text-16 font-bold', offen ? 'text-weiss' : 'text-tinte')}>{nummer}</span>
        )}
      </span>
      {linie === null ? null : linie === 'voll' ? (
        <span className="weg-linie -mb-12 w-1 flex-1 bg-gold" />
      ) : (
        <span className="-mb-12 w-0 flex-1 border-l-4 border-dashed border-weiss/50" />
      )}
    </div>
  );
}
