import { Check } from 'lucide-react';
import { type CSSProperties, type ReactNode, useState } from 'react';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { GEBETE, type Gebet, type Tageszeiten } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import { abschnittsDauern } from './zeiten';

/** Der Himmel einer Bahn: am Rechner von oben nach unten, am Telefon quer */
const FLAECHE = 'buehne-himmel max-md:bg-linear-to-r max-md:from-licht-1 max-md:to-licht-2';

/**
 * Tagesbahnen (ADR 0055, Muster 13), das Kopfbild der Gebetszeiten: Der Tag als sechs Flächen, jede im Licht ihrer Zeit
 * (`data-licht` an der Bahn), so breit wie sie wirklich dauert – im Dezember ist die Nacht riesig, im Juni schmal. Die
 * laufende Bahn öffnet sich auf mindestens die halbe Breite und trägt das nächste Gebet (`children`); welche das ist, sagt
 * `data-licht` am <html>, deshalb springt beim Laden nichts (Regeln in `gestaltung/tageslauf.css`). Am Telefon liegen die Bahnen
 * quer und tragen selbst Zeit, Name und Bedeutung: alle sechs Zeiten auf dem ersten Bildschirm, die laufende Bahn offen.
 * Zwischen md und lg steht das nächste Gebet zuerst, darunter der Tag als niedriges Band. Die Bahnen selbst sind ein Bild
 * (`aria-hidden`); die Liste für Hilfstechnik steht im Reiter „Heute“. In der Nachtfassung liegt vor den drei hellen Himmeln ein
 * Schirm (`tagesbahn`, nacht.css).
 *
 * Vorschau (`Tageslauf`): Zieht jemand den Stern, nehmen alle sechs Bahnen das Licht dieser Stunde an, und der alte Himmel zieht
 * Bahn für Bahn in Richtung des Fingers ab. Die offene Bahn bleibt dabei die laufende (`data-offen`).
 */
export function Tagesbahnen({
  bemessung,
  zeiten,
  minute,
  namen,
  arabisch,
  beschreibungen,
  muster,
  vorschau = null,
  offen,
  lauf,
  children,
}: {
  /** Tag, nach dem sich die Breiten richten (Serverdatum: gleich vor und nach der Hydrierung) */
  bemessung: Tageszeiten;
  zeiten: Tageszeiten;
  /** Minute des Tages in Wetzlar; null bis zur Hydrierung */
  minute: number | null;
  namen: Record<Gebet, string>;
  arabisch: Record<Gebet, string>;
  /** „Nachmittagsgebet“ … unter dem Namen, nur am Telefon */
  beschreibungen: Record<Gebet, string>;
  /** Fliesen je Bahn, auf dem Server gerechnet */
  muster?: Record<Gebet, ReactNode>;
  /** Licht der Vorschau; null: jede Bahn in ihrem eigenen */
  vorschau?: Gebet | null;
  /** Offene Bahn während der Vorschau */
  offen?: string;
  /** Der ziehbare Stern auf der Tageslinie */
  lauf?: ReactNode;
  children: ReactNode;
}) {
  // Der Himmel davor zieht ab, wenn das Licht wechselt (Muster „Information aus vorherigem Rendern“)
  const [himmel, setHimmel] = useState<{ nr: number; licht: Gebet | null; davor: Gebet | null }>({ nr: 0, licht: vorschau, davor: null });
  if (himmel.licht !== vorschau) setHimmel({ nr: himmel.nr + 1, licht: vorschau, davor: himmel.licht });
  // Vorwärts in den Tag zieht er nach rechts ab, zurück nach links; beim Loslassen und beim ersten Griff nach rechts
  const vor = himmel.davor === null || himmel.licht === null || GEBETE.indexOf(himmel.licht) > GEBETE.indexOf(himmel.davor);
  const dauern = abschnittsDauern(bemessung);
  const beginn = minutenAus(zeiten.imsak);
  // Der Gebetstag beginnt mit Imsak: Minuten davor zählen zur Nacht des Vortags
  const seitImsak = (m: number) => (m - beginn + 1440) % 1440;
  const jetzt = minute === null ? null : seitImsak(minute);
  return (
    <div
      data-offen={offen}
      className="tagesbahnen relative text-licht-text max-md:grid max-md:grid-cols-[minmax(0,1fr)] max-md:grid-rows-[repeat(6,minmax(3.5rem,auto)_auto)] lg:grid lg:h-[clamp(35rem,calc(100svh-22.5rem),44rem)] lg:grid-cols-(--spalten) lg:grid-rows-[78fr_22fr] print:hidden wand:h-[clamp(44rem,calc(100svh-22.5rem),66rem)]"
      style={
        {
          '--spalten': dauern.map((d, i) => `minmax(var(--b${i + 1}), ${d}fr)`).join(' '),
          '--band': dauern.map((d) => `minmax(12.5vw, ${d}fr)`).join(' '),
          '--blatt': vor ? 1 : -1,
        } as CSSProperties
      }
    >
      {/* In der Vorschau im Licht der Bahnen (`tageszeile`: nachts dasselbe gefärbte Glas), sonst im Licht der laufenden Zeit */}
      <div
        data-licht={vorschau ?? undefined}
        className={klassen(
          'tagesbahn-inhalt relative flex min-w-0 flex-col justify-end text-licht-text max-md:z-10 max-md:col-start-1 md:row-start-1 md:max-lg:bg-licht-1 lg:pointer-events-none lg:z-10',
          vorschau ? 'tageszeile' : 'licht-der-zeit',
        )}
      >
        {children}
      </div>
      <div aria-hidden="true" className="max-md:contents md:max-lg:grid md:max-lg:h-56 md:max-lg:grid-cols-(--band) lg:contents">
        {GEBETE.map((g, i) => {
          const von = seitImsak(minutenAus(zeiten[g]));
          const vergangen = jetzt !== null && jetzt >= von;
          const laeuft = vergangen && jetzt < von + dauern[i];
          // Häkchen am Telefon nach der Uhr des Tages: Vor Imsak ist von heute noch nichts vorbei
          const vorbei = minute !== null && minute >= minutenAus(zeiten[g]);
          const anteil = laeuft ? (jetzt - von) / dauern[i] : vergangen ? 1 : 0;
          const licht = vorschau ?? g;
          const alt = himmel.davor ?? g;
          return (
            <div
              key={g}
              data-licht={licht}
              className={klassen('tagesbahn relative isolate min-w-0 text-licht-text lg:row-span-full', FLAECHE)}
              style={{ '--i': i, '--reihe': vor ? i : GEBETE.length - 1 - i, '--a': anteil.toFixed(4) } as CSSProperties}
            >
              {himmel.nr > 0 && alt !== licht ? (
                <div key={himmel.nr} className="tagesbahn-abzug">
                  <div>
                    <div data-licht={alt} className={FLAECHE} />
                  </div>
                </div>
              ) : null}
              <div className="max-md:absolute max-md:inset-0 max-md:-z-10 max-md:overflow-clip md:contents">{muster?.[g]}</div>
              {/* Tageslinie über alle Bahnen: verstrichene Zeit kräftig, der Stern (`Tageslauf`) steht bei „jetzt“ */}
              <span className="absolute inset-x-0 top-0 h-1 bg-licht-text/25 max-md:hidden" />
              <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-(--a) bg-licht-text max-md:hidden" />
              <span className="grid h-14 grid-cols-[5.25rem_minmax(0,1fr)_auto] items-center gap-x-3 pr-4 pl-5 md:hidden">
                <span className={klassen('zeit text-30 leading-none', vorbei && !laeuft && 'font-normal')}>{zeiten[g]}</span>
                <span className="flex min-w-0 flex-col">
                  <span className={klassen('font-display text-20 leading-tight', vorbei && !laeuft ? 'font-medium' : 'font-bold')}>
                    {namen[g]}
                  </span>
                  <span className="text-16 leading-tight text-licht-text-2">{beschreibungen[g]}</span>
                </span>
                {vorbei && !laeuft ? <Check className="size-6" /> : null}
              </span>
              <span className="tagesbahn-kopf flex flex-col items-baseline gap-x-4 px-3 pt-4 max-md:hidden lg:pt-6">
                <span className="text-[clamp(1rem,1.25vw,1.25rem)] leading-tight font-bold hyphens-none">{namen[g]}</span>
                <span className="zeit text-[clamp(1.375rem,2.1vw,2rem)] leading-tight">{zeiten[g]}</span>
                <span
                  lang="ar"
                  dir="rtl"
                  className="font-kufi text-[clamp(1.25rem,1.8vw,1.75rem)] leading-loose text-licht-text-2 max-lg:hidden"
                >
                  {arabisch[g]}
                </span>
              </span>
            </div>
          );
        })}
      </div>
      {lauf}
    </div>
  );
}
