'use no memo';

import '@/app/gestaltung/tageslauf.css';
import { Check } from 'lucide-react';
import { type CSSProperties, Fragment, type ReactNode, useState } from 'react';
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
 * quer und tragen selbst Zeit, Name und Bedeutung: alle sechs Zeiten auf dem ersten Bildschirm, die nächste wächst in ihrer eigenen
 * Zeile (`naechste`), darunter steht die Restzeit.
 * Zwischen md und lg steht das nächste Gebet zuerst, darunter der Tag als niedriges Band. Die Bahnen selbst sind ein Bild
 * (`aria-hidden`); die Liste für Hilfstechnik steht im Reiter „Heute“. In der Nachtfassung liegt vor den drei hellen Himmeln ein
 * Schirm (`tagesbahn`, nacht.css).
 *
 * Vorschau (`Tageslauf`): Zieht jemand den Stern, nehmen alle sechs Bahnen das Licht dieser Stunde an, und der alte Himmel zieht
 * Bahn für Bahn in Richtung des Fingers ab. Die offene Bahn bleibt dabei die laufende (`data-offen`). Schrift und Himmel wechseln an
 * derselben Kante: Die alte Schrift liegt als Abbild davor (`schrift-geht`), die neue kommt mit der Kante (`schrift-kommt`).
 *
 * Umblättern (`wende`, Welle 20): Wechselt der Tag, ziehen die Bahnen von gestern samt ihren Zeiten ab, darunter stehen schon die
 * neuen. Der Freitag bekommt in der Mittagsbahn eine eigene Zeile (`freitag`).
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
  naechste,
  lauf,
  wende,
  freitag,
  children,
}: {
  /** Tag, nach dem sich die Breiten richten (Serverdatum: gleich vor und nach der Hydrierung) */
  bemessung: Tageszeiten;
  zeiten: Tageszeiten;
  /** Minute des Tages in Wetzlar; null bis zur Hydrierung und solange der gezeigte Tag noch nicht begonnen hat */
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
  /** Telefon: Zeile, die als nächste wächst; „keine“: Das nächste Gebet liegt nicht im gezeigten Tag. undefined bis zur Hydrierung */
  naechste?: Gebet | 'keine';
  /** Der ziehbare Stern auf der Tageslinie */
  lauf?: ReactNode;
  /** Der Tag, der gerade abzieht; `vor`: zum nächsten Tag geblättert */
  wende?: {
    nr: number;
    vor: boolean;
    zeiten: Tageszeiten;
    minute: number | null;
    namen: Record<Gebet, string>;
    beschreibungen: Record<Gebet, string>;
    onFertig: () => void;
  };
  /** Zeile in der Mittagsbahn am Freitag, in ihrem Licht */
  freitag?: (licht: Gebet, schrift?: string) => ReactNode;
  /** Das nächste Gebet; `abbild`: ohne Namen und Rolle, im alten Licht */
  children: (abbild: boolean) => ReactNode;
}) {
  // Der Himmel davor zieht ab, wenn das Licht wechselt (Muster „Information aus vorherigem Rendern“)
  const [himmel, setHimmel] = useState<{ nr: number; licht: Gebet | null; davor: Gebet | null }>({ nr: 0, licht: vorschau, davor: null });
  if (himmel.licht !== vorschau) setHimmel({ nr: himmel.nr + 1, licht: vorschau, davor: himmel.licht });
  // Vorwärts in den Tag zieht er nach rechts ab, zurück nach links; beim Loslassen und beim ersten Griff nach rechts
  const vor = himmel.davor === null || himmel.licht === null || GEBETE.indexOf(himmel.licht) > GEBETE.indexOf(himmel.davor);
  const dauern = abschnittsDauern(bemessung);
  const wechselt = himmel.nr > 0;
  const kommt = wechselt ? 'schrift-kommt' : undefined;
  const inhalt =
    'tagesbahn-inhalt relative flex min-w-0 flex-col justify-end text-licht-text max-md:z-10 max-md:col-start-1 md:row-start-1 md:max-lg:bg-licht-1 lg:pointer-events-none lg:z-10';
  return (
    <div
      data-offen={offen}
      data-naechste={naechste}
      data-freitag={freitag ? '' : undefined}
      data-vorschau={vorschau ? '' : undefined}
      data-takt={himmel.nr % 2}
      className="tagesbahnen relative text-licht-text max-md:grid max-md:grid-cols-[minmax(0,1fr)] max-md:grid-rows-[repeat(6,auto_auto)] lg:grid lg:h-[clamp(35rem,calc(100svh-22.5rem),44rem)] lg:grid-cols-(--spalten) lg:grid-rows-[78fr_22fr] print:hidden wand:h-[clamp(44rem,calc(100svh-22.5rem),66rem)]"
      style={
        {
          '--spalten': dauern.map((d, i) => `minmax(var(--b${i + 1}), ${d}fr)`).join(' '),
          '--band': dauern.map((d, i) => `minmax(${freitag && i === 2 ? 'max(12.5vw, 8.5rem)' : '12.5vw'}, ${d}fr)`).join(' '),
          '--blatt': vor ? 1 : -1,
        } as CSSProperties
      }
    >
      {/* In der Vorschau im Licht der Bahnen (`tageszeile`: nachts dasselbe gefärbte Glas), sonst im Licht der laufenden Zeit */}
      <div data-licht={vorschau ?? undefined} className={klassen(inhalt, vorschau ? 'tageszeile' : 'licht-der-zeit', kommt)}>
        <div>{children(false)}</div>
      </div>
      {wechselt ? (
        <div
          key={himmel.nr}
          aria-hidden="true"
          data-licht={himmel.davor ?? offen}
          className={klassen(inhalt, 'tageszeile schrift-geht', himmel.davor === null && 'licht-der-bahn')}
        >
          <div>{children(true)}</div>
        </div>
      ) : null}
      {freitag?.(vorschau ?? 'ogle', kommt)}
      {wechselt ? <Fragment key={`freitag-${himmel.nr}`}>{freitag?.(himmel.davor ?? 'ogle', 'schrift-geht')}</Fragment> : null}
      <div aria-hidden="true" className="max-md:contents md:max-lg:grid md:max-lg:h-56 md:max-lg:grid-cols-(--band) lg:contents">
        {GEBETE.map((g, i) => {
          const { vorbei, laeuft, anteil } = stand(zeiten, minute, i, dauern);
          const altStand = wende ? stand(wende.zeiten, wende.minute, i, dauern) : null;
          const licht = vorschau ?? g;
          const alt = himmel.davor ?? g;
          const zieht = wechselt && alt !== licht;
          const zeile = {
            zeit: zeiten[g],
            name: namen[g],
            arabisch: arabisch[g],
            beschreibung: beschreibungen[g],
            vergangen: vorbei && !laeuft,
          };
          return (
            <div
              key={g}
              data-licht={licht}
              className={klassen('tagesbahn relative isolate min-w-0 text-licht-text lg:row-span-full', FLAECHE)}
              style={{ '--i': i, '--reihe': vor ? i : GEBETE.length - 1 - i, '--a': anteil.toFixed(4) } as CSSProperties}
            >
              {zieht ? (
                <div key={`himmel-${himmel.nr}`} className="tagesbahn-abzug">
                  <div>
                    <div data-licht={alt} className={FLAECHE} />
                  </div>
                </div>
              ) : null}
              <div className="max-md:absolute max-md:inset-0 max-md:-z-10 max-md:overflow-clip md:contents">{muster?.[g]}</div>
              {/* Tageslinie über alle Bahnen: verstrichene Zeit kräftig, der Stern (`Tageslauf`) steht bei „jetzt“ */}
              <span className="absolute inset-x-0 top-0 h-1 bg-licht-text/25 max-md:hidden" />
              <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-(--a) bg-licht-text max-md:hidden" />
              <div className={klassen('tagesbahn-schrift', zieht && kommt)}>
                <div>
                  <Bahnzeile {...zeile} />
                </div>
              </div>
              {zieht ? (
                <div key={`schrift-${himmel.nr}`} data-licht={alt} className="tagesbahn-schrift tageszeile schrift-geht text-licht-text">
                  <div>
                    <Bahnzeile {...zeile} />
                  </div>
                </div>
              ) : null}
              {wende && altStand ? (
                <div
                  key={`tag-${wende.nr}`}
                  onAnimationEnd={(e) => i === GEBETE.length - 1 && e.target === e.currentTarget && wende.onFertig()}
                  className="tagesbahn-abzug tagesbahn-wende"
                  style={{ '--blatt': wende.vor ? -1 : 1, '--reihe': i } as CSSProperties}
                >
                  <div>
                    <div className={FLAECHE}>
                      <Bahnzeile
                        zeit={wende.zeiten[g]}
                        name={wende.namen[g]}
                        arabisch={arabisch[g]}
                        beschreibung={wende.beschreibungen[g]}
                        vergangen={altStand.vorbei && !altStand.laeuft}
                      />
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      {lauf}
    </div>
  );
}

/** Wo der Tag in seiner i-ten Bahn steht. Der Gebetstag beginnt mit Imsak: Minuten davor zählen zur Nacht des Vortags. */
function stand(zeiten: Tageszeiten, minute: number | null, i: number, dauern: number[]) {
  if (minute === null) return { vorbei: false, laeuft: false, anteil: 0 };
  const seitImsak = (m: number) => (m - minutenAus(zeiten.imsak) + 1440) % 1440;
  const zeit = minutenAus(zeiten[GEBETE[i]!]);
  const [jetzt, von, dauer] = [seitImsak(minute), seitImsak(zeit), dauern[i]!];
  const vergangen = jetzt >= von;
  const laeuft = vergangen && jetzt < von + dauer;
  // Häkchen am Telefon nach der Uhr des Tages: Vor Imsak ist von heute noch nichts vorbei
  return { vorbei: minute >= zeit, laeuft, anteil: laeuft ? (jetzt - von) / dauer : vergangen ? 1 : 0 };
}

/** Uhrzeit, Name und Bedeutung einer Bahn: am Telefon als Zeile, am Rechner als Kopf der Spalte mit dem Schriftbild */
function Bahnzeile({
  zeit,
  name,
  arabisch,
  beschreibung,
  vergangen,
}: {
  zeit: string;
  name: string;
  arabisch: string;
  beschreibung: string;
  vergangen: boolean;
}) {
  return (
    <>
      {/* Höhe, Spalten und Größe der Ziffern in tageslauf.css. Große Schrift: Uhrzeit und Name in einer Zeile, die Bedeutung darunter */}
      <span data-lang={name.length > 10 || undefined} className="tagesbahn-zeile">
        <span className={klassen('zeit leading-none', vergangen && 'font-normal')}>{zeit}</span>
        <span className="flex min-w-0 flex-col gross:contents">
          <span className={klassen('font-display leading-tight', vergangen ? 'font-medium' : 'font-bold')}>{name}</span>
          <span className="text-16 leading-tight text-licht-text-2 gross:col-span-full gross:row-start-2 gross:pe-8">{beschreibung}</span>
        </span>
        {vergangen ? <Check className="size-6 gross:col-start-2 gross:row-start-2" /> : null}
      </span>
      <span className="tagesbahn-kopf flex flex-col items-baseline gap-x-4 px-3 pt-4 max-md:hidden lg:pt-6">
        <span className="text-[clamp(1rem,1.25vw,1.25rem)] leading-tight font-bold hyphens-none">{name}</span>
        <span className="zeit text-[clamp(1.375rem,2.1vw,2rem)] leading-tight">{zeit}</span>
        <span lang="ar" dir="rtl" className="font-kufi text-[clamp(1.25rem,1.8vw,1.75rem)] leading-loose text-licht-text-2 max-lg:hidden">
          {arabisch}
        </span>
      </span>
    </>
  );
}
