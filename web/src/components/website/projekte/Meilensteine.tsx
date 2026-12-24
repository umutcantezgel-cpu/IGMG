import '@/app/gestaltung/bau.css';
import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';
import { Achtstern } from '@/components/website/Icons';
import { Text, textMitSprache } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { ProjekteInhalt } from '@/lib/validierung/seiteninhalte/projekte';
import { Bogenbau } from './Bogenbau';
import { Einlass } from './Einlass';
import { brauchtRueckfall, sichtbareMeilensteine } from './hilfen';

/** Bauschritte des Bogens (`Bogenbau`) */
const BAUSCHRITTE = 6;

/** Jahreszahl aus einer Datumsangabe wie „März 2024“; ohne Jahr leer */
function jahrAus(datum: string): string {
  return /(?:19|20)\d{2}/.exec(datum)?.[0] ?? '';
}

/**
 * Projektmeilensteine (ADR 0055, Sprungziel #meilensteine): Beim Rollen entsteht ein Bogen, Stein für Stein – jeder Meilenstein
 * ist ein Bauschritt (`Bogenbau`). Die Bühne haftet, daneben (am Telefon und am Tablet hochkant darunter) zieht die goldene Linie durch alle
 * Meilensteine; wo ein neues Jahr beginnt, steht es riesig, am Ende das Jahr der Fertigstellung (nur bei fertiggestelltem
 * Projekt und gepflegtem Jahr). Hinter dem letzten erledigten Meilenstein ist die Linie gestrichelt, und vom Bogen bleibt dort
 * nur der Riss. Ohne Einträge entfällt der Abschnitt.
 * Sind alle erledigt, sagt der Stand „6 von 6“ schon alles – „Abgeschlossen“ steht dann nur für Screenreader (PR-5).
 * Steht die Tür offen, fällt ihr Licht über die Schwelle weiter nach unten auf den Weg hinein (`Einlass`).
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
  const offen = alleErledigt && inhalt.projekt.status === 'fertiggestellt';
  const ende = offen ? inhalt.projekt.fertigstellung : null;
  const daten = liste.map((m) => textMitSprache(m.datum, sprache, { platzhalter: true }));
  const jahre = daten.map((d) => jahrAus(d.text));
  // Ein Jahr steht nur dort, wo es gegenüber dem zuletzt genannten wechselt
  const jahrNeu = jahre.map((j, i) => (j && j !== jahre.slice(0, i).findLast(Boolean) ? j : ''));
  const stationen = liste.length + (ende === null ? 0 : 1);
  // Jeder Bauschritt hängt an einem Meilenstein; bei mehr oder weniger als sechs verteilen sie sich gleichmäßig
  const zuordnung = Array.from({ length: BAUSCHRITTE }, (_, i) => Math.round((i * (liste.length - 1)) / (BAUSCHRITTE - 1)));
  return (
    <section id="meilensteine" aria-labelledby="meilensteine-titel" className="scroll-mt-24 bg-gruen-950 text-weiss">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-4 px-4 pt-abschnitt-klein pb-8 md:px-8 lg:pb-0">
        <h2 id="meilensteine-titel" className="text-display-2 font-bold text-balance hyphens-auto md:hyphens-manual">
          {t('bezeichnungen.meilensteine')}
        </h2>
        <p className="flex max-w-text flex-col gap-1 text-18 text-gruen-100">
          <span className="font-bold">
            {t('meilenstein.stand', { erledigt: liste.filter((m) => m.erledigt).length, gesamt: liste.length })}
          </span>
          <span>{t('meilenstein.sinnbild')}</span>
        </p>
        {rueckfall ? <p className="text-18 text-gruen-100">{tAllg('nurDeutsch')}</p> : null}
      </div>
      <div className="bau mx-auto grid max-w-(--container-inhalt) grid-cols-1 gap-x-16 px-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-x-6 md:px-8 lg:grid-cols-2 lg:gap-x-16">
        <div className="bau-buehne z-10 flex h-[46svh] items-end justify-center self-start bg-gruen-950 max-md:haftet-0 max-md:-mx-4 max-md:border-b-4 max-md:border-gold md:sticky md:top-0 md:h-svh md:items-center">
          <Bogenbau
            zuordnung={zuordnung}
            erledigt={liste.map((m) => m.erledigt)}
            className="h-full max-h-200 w-full md:h-[92svh] wand:max-h-none"
          />
        </div>
        <div className="bau-liste pt-12 pb-abschnitt md:pt-[12svh] md:pb-[6svh]">
          <ol>
            {liste.map((m, i) => {
              const datum = daten[i]!;
              const letzte = i === stationen - 1;
              return (
                <li key={i} className={cn('bau-schritt', REIHE)} style={{ viewTimelineName: `--bau-${i}` } as CSSProperties}>
                  <Marke
                    stand={m.erledigt ? 'erledigt' : i === zuletzt + 1 ? 'naechster' : 'offen'}
                    nummer={i + 1}
                    linie={letzte ? null : i < zuletzt || (i === zuletzt && ende !== null) ? 'voll' : 'offen'}
                    tief={jahrNeu[i] !== ''}
                  />
                  <div
                    className={cn(
                      'bau-feld flex min-w-0 flex-col gap-2',
                      letzte ? null : 'min-h-[30svh] pb-10 md:min-h-[38svh] md:pb-14 lg:min-h-[31svh]',
                    )}
                  >
                    {/* Das Jahr steht groß, das ganze Datum darunter in der Zeile */}
                    {jahrNeu[i] ? (
                      <p aria-hidden className="bau-jahr mb-3 zeit text-buehne leading-none! font-bold text-gold">
                        {jahrNeu[i]}
                      </p>
                    ) : null}
                    <Text
                      feld={m.titel}
                      sprache={sprache}
                      als="h3"
                      className="text-30 leading-tight font-bold text-balance break-words lg:text-36 xl:text-display-2"
                      platzhalter
                    />
                    <Text
                      feld={m.beschreibung}
                      sprache={sprache}
                      als="p"
                      className="max-w-text text-20 text-pretty text-gruen-100 lg:text-24"
                      platzhalter
                    />
                    {datum.text ? (
                      <p lang={datum.lang} className="zeit text-20 font-bold text-gold lg:text-24">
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
            <div className={REIHE}>
              <Marke stand="ziel" nummer={0} linie={null} tief />
              <p className="flex min-w-0 flex-col gap-3">
                <span className="zeit text-buehne leading-none! font-bold text-gold">{ende}</span>
                <span className="font-display text-30 leading-tight font-bold md:text-36">{t('bezeichnungen.fertigstellung')}</span>
              </p>
            </div>
          )}
        </div>
      </div>
      {offen ? <Einlass /> : null}
    </section>
  );
}

const REIHE = 'grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 md:grid-cols-[3.5rem_minmax(0,1fr)] md:gap-x-4 lg:gap-x-8';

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
  // Haken und Nummer liegen auf Gold oder Weiß, auch nachts: immer die dunkle Tinte des Tages
  return (
    <div aria-hidden className="flex flex-col items-center">
      <span
        className={cn(
          'relative flex size-10 shrink-0 items-center justify-center md:size-12',
          tief && 'mt-1.5 md:mt-6 lg:mt-11',
          offen ? 'rounded-pill border-2 border-dashed border-weiss' : stand === 'ziel' ? 'text-weiss' : 'text-gold',
        )}
      >
        {offen ? null : <Achtstern viewBox="3.5 3.5 17 17" className="absolute inset-0 size-full" />}
        {stand === 'erledigt' || stand === 'ziel' ? (
          <Check className="relative size-5 text-(--tag-tinte) md:size-6" strokeWidth={3} />
        ) : (
          <span className={cn('relative text-16 font-bold', offen ? 'text-weiss' : 'text-(--tag-tinte)')}>{nummer}</span>
        )}
      </span>
      {linie === null ? null : linie === 'voll' ? (
        <span className="bau-linie -mb-12 w-1 flex-1 bg-gold" />
      ) : (
        <span className="-mb-12 w-0 flex-1 border-l-4 border-dashed border-weiss/50" />
      )}
    </div>
  );
}
