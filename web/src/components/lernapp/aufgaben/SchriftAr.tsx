'use client';

import { lazy, Suspense, useMemo } from 'react';
import { buchstabeFuer, formen, zeichen } from '@/lib/elifbe/alphabet';
import { silbeFuer } from '@/lib/elifbe/silben';
import { schriftOptionen, schriftReihenfolge } from '@/lib/lernapp/aufgaben/auswertung/schrift_ar';
import { fragtZeichen } from '@/lib/lernapp/aufgaben/schau';
import { formatiere } from '@/lib/lernapp/format';
import type { AufgabenProps, UiSprache } from '../typen';
import { Loesungsfach } from './Loesungsfach';
import { TAFELPAAR, wortmass } from './optionsstil';
import { Schriftzeichen } from './Schriftzeichen';
import { Wahlgruppe } from './Wahlgruppe';

/** Bewertung dieses Typs (lädt mit der Komponente, `lader.ts`). */
export { bewerteSchriftAr as bewerte } from '@/lib/lernapp/aufgaben/auswertung/schrift_ar';

/** Nachspuren mit Schreibweg und Glyphen als eigener Chunk (Glyphen und Züge ≈ 14 KB gz, nur bei `nachspuren`). */
const Nachspuren = lazy(() => import('./Nachspuren'));

/**
 * Übungstyp `schrift_ar` (PLAN §4.4): Elifbe-Logik im Lektionsspieler. Buchstaben und Silben entstehen aus Codepunkten
 * (`lib/elifbe/alphabet.ts`, `silben.ts`), Namen aus `messages/lernapp` (`aufgaben2.schriftAr.namen`). Die gezeigte
 * Glyphe trägt nur eine neutrale Beschriftung (der Name wäre die Lösung). Unter der Schreiblinie liegt das Fach für die
 * Antwort. Jede zweite Frage „erkennen“ geht andersherum (`fragtZeichen`): Der Name steht auf der Tafel, die Linie darüber ist
 * leer, bis ein Zeichen darauf liegt. Nach dem Prüfen zeigt jede Platte Zeichen und Name. Nachspuren lädt erst bei Bedarf.
 */
export default function SchriftAr({
  aufgabe,
  weitere,
  sprache,
  ziffern,
  gesperrt,
  auswertung,
  antwort,
  setzeAntwort,
  gibAb,
}: AufgabenProps<'schrift_ar'>) {
  const t = weitere.aufgaben2.schriftAr;
  const g = weitere.aufgaben2.gemeinsam;
  const reihe = useMemo(() => schriftReihenfolge(aufgabe), [aufgabe]);
  const slugs = schriftOptionen(aufgabe);
  const b = buchstabeFuer(aufgabe.ziel);
  if (!b) return null;
  const umschrift = sprache === 'tr' ? 'tr' : 'de';

  if (aufgabe.art === 'nachspuren')
    return (
      <Suspense fallback={<p className="lerntafel tafel-laedt text-18">{t.laedt}</p>}>
        <Nachspuren
          buchstabe={b}
          name={t.namen[aufgabe.ziel]}
          texte={t}
          sprache={sprache}
          ziffern={ziffern}
          gesperrt={gesperrt}
          fertig={(spur) => gibAb({ typ: 'schrift_ar', spur })}
        />
      </Suspense>
    );

  type Slug = (typeof slugs)[number];
  const form = aufgabe.form ?? 'ende';
  const vokal = aufgabe.vokal ?? 'fatha';
  const buchstabe = (slug: Slug) => {
    const x = buchstabeFuer(slug);
    return x ? zeichen(x) : slug;
  };
  const andersherum = fragtZeichen(aufgabe);
  let vorgabe = zeichen(b);
  let beschriftung = t.zeichen;
  /** Antwort als Text und ihre Sprache (Buchstabe: Arabisch, Name und Umschrift: Oberfläche) */
  let wort: (slug: Slug) => string = (s) => t.namen[s];
  let wortSprache: UiSprache = sprache;
  if (aufgabe.art === 'zuordnen') {
    vorgabe = formen(b)[form];
    beschriftung = formatiere(t.formZeichen, { form: t.form[form] }, sprache, ziffern);
  } else if (aufgabe.art === 'lesen') {
    vorgabe = silbeFuer(aufgabe.ziel, vokal)?.text ?? zeichen(b);
    beschriftung = t.silbe;
    wort = (s) => silbeFuer(s, vokal)?.umschrift[umschrift] ?? s;
  }
  if (andersherum || aufgabe.art === 'zuordnen') {
    wortSprache = 'ar';
    wort = buchstabe;
  }
  // die richtige Antwort steht im Inhalt an erster Stelle (`schriftOptionen`)
  const gewaehlt = antwort && 'wahl' in antwort ? antwort.wahl : null;
  const gelegt = auswertung ? 0 : gewaehlt;
  const stand = auswertung ? 'geloest' : gelegt === null ? 'leer' : 'gelegt';
  const platte = (s: Slug) => (wortSprache === 'ar' ? <Schriftzeichen text={wort(s)} /> : wort(s));
  /** Nach dem Prüfen steht das Gegenstück dabei: zum Namen das Zeichen, zum Zeichen der Name */
  const dazu = (s: Slug) =>
    wortSprache === 'ar' ? t.namen[s] : <Schriftzeichen text={aufgabe.art === 'lesen' ? (silbeFuer(s, vokal)?.text ?? s) : buchstabe(s)} />;

  return (
    <div
      className={`${TAFELPAAR} kurzwahl ${reihe.length === 3 ? 'kurzwahl-drei' : ''} ${wortSprache === 'ar' && reihe.length === 3 ? 'kurzwahl-zeichen' : ''}`}
    >
      <div className="lerntafel schreibtafel buchstabe-ar">
        {andersherum ? (
          <>
            <p aria-hidden key={stand} className={`zeichenplatz zeichenplatz-${stand}`}>
              <Schriftzeichen text={gelegt === null ? '' : buchstabe(slugs[gelegt]!)} linie />
            </p>
            <p className="buchstabenname" style={wortmass(t.namen[aufgabe.ziel])}>
              {t.namen[aufgabe.ziel]}
            </p>
          </>
        ) : (
          <>
            <p className="zeichenplatz">
              <Schriftzeichen text={vorgabe} bild={beschriftung} linie />
            </p>
            <Loesungsfach im="zeile" wort={gelegt === null ? null : wort(slugs[gelegt]!)} stand={stand} sprache={wortSprache} />
          </>
        )}
      </div>
      <Wahlgruppe
        legende={andersherum ? t.namen[aufgabe.ziel] : beschriftung}
        tasten={g.tasten}
        optionen={reihe.map((i) => ({ index: i, inhalt: platte(slugs[i]!), zusatz: auswertung ? dazu(slugs[i]!) : undefined }))}
        gewaehlt={gewaehlt}
        richtig={auswertung ? 0 : null}
        gesperrt={gesperrt}
        setze={(wahl) => setzeAntwort({ typ: 'schrift_ar', wahl })}
        sprache={sprache}
        ziffern={ziffern}
        markeRichtig={g.richtigeAntwort}
        markeFalsch={g.deineAntwort}
        mass={wortSprache === 'ar' ? undefined : wortmass(...slugs.map(wort))}
      />
    </div>
  );
}
