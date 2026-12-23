'use client';

import { lazy, type ReactNode, Suspense, useMemo } from 'react';
import { buchstabeFuer, formen, zeichen } from '@/lib/elifbe/alphabet';
import { silbeFuer } from '@/lib/elifbe/silben';
import { schriftOptionen, schriftReihenfolge } from '@/lib/lernapp/aufgaben/auswertung/schrift_ar';
import { formatiere } from '@/lib/lernapp/format';
import type { AufgabenProps, UiSprache } from '../typen';
import { Loesungsfach } from './Loesungsfach';
import { TAFELPAAR } from './optionsstil';
import { Wahlgruppe } from './Wahlgruppe';

/** Bewertung dieses Typs (lädt mit der Komponente, `lader.ts`). */
export { bewerteSchriftAr as bewerte } from '@/lib/lernapp/aufgaben/auswertung/schrift_ar';

/** Nachspuren mit Schreibweg und Glyphen als eigener Chunk (Glyphen und Züge ≈ 14 KB gz, nur bei `nachspuren`). */
const Nachspuren = lazy(() => import('./Nachspuren'));

const ARABISCH = 'font-arabic';

/**
 * Übungstyp `schrift_ar` (PLAN §4.4): Elifbe-Logik im Lektionsspieler. Buchstaben und Silben entstehen aus Codepunkten
 * (`lib/elifbe/alphabet.ts`, `silben.ts`), Namen aus `messages/lernapp` (`aufgaben2.schriftAr.namen`). Die gezeigte
 * Glyphe trägt nur eine neutrale Beschriftung (der Name wäre die Lösung). Unter der Schreiblinie liegt das Fach für die Antwort. Nachspuren lädt erst bei Bedarf.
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

  let vorgabe: string;
  let beschriftung: string;
  /** Antwort als Text und ihre Sprache (Buchstabe: Arabisch, Name und Umschrift: Oberfläche) */
  let wort: (slug: (typeof slugs)[number]) => string;
  let wortSprache: UiSprache = sprache;
  if (aufgabe.art === 'erkennen') {
    vorgabe = zeichen(b);
    beschriftung = t.zeichen;
    wort = (s) => t.namen[s];
  } else if (aufgabe.art === 'zuordnen') {
    const form = aufgabe.form ?? 'ende';
    vorgabe = formen(b)[form];
    beschriftung = formatiere(t.formZeichen, { form: t.form[form] }, sprache, ziffern);
    wortSprache = 'ar';
    wort = (s) => {
      const x = buchstabeFuer(s);
      return x ? zeichen(x) : s;
    };
  } else {
    const vokal = aufgabe.vokal ?? 'fatha';
    vorgabe = silbeFuer(aufgabe.ziel, vokal)?.text ?? zeichen(b);
    beschriftung = t.silbe;
    wort = (s) => silbeFuer(s, vokal)?.umschrift[umschrift] ?? s;
  }
  const option = (s: (typeof slugs)[number]): ReactNode =>
    wortSprache === 'ar' ? (
      <span lang="ar" dir="rtl" className={`${ARABISCH} text-arabisch-2`}>
        {wort(s)}
      </span>
    ) : (
      wort(s)
    );
  // die richtige Antwort steht im Inhalt an erster Stelle (`schriftOptionen`)
  const gewaehlt = antwort && 'wahl' in antwort ? antwort.wahl : null;
  const gelegt = auswertung ? 0 : gewaehlt;

  return (
    <div className={`${TAFELPAAR} kurzwahl ${reihe.length === 3 ? 'kurzwahl-drei' : ''}`}>
      <div className="lerntafel schreibtafel buchstabe-ar">
        <p className="buchstabenzeile">
          <span role="img" aria-label={beschriftung} lang="ar" dir="rtl" className={ARABISCH}>
            {vorgabe}
          </span>
        </p>
        <Loesungsfach
          im="zeile"
          wort={gelegt === null ? null : wort(slugs[gelegt]!)}
          stand={auswertung ? 'geloest' : gelegt === null ? 'leer' : 'gelegt'}
          sprache={wortSprache}
        />
      </div>
      <Wahlgruppe
        legende={beschriftung}
        tasten={g.tasten}
        optionen={reihe.map((i) => ({ index: i, inhalt: option(slugs[i]!) }))}
        gewaehlt={gewaehlt}
        richtig={auswertung ? 0 : null}
        gesperrt={gesperrt}
        setze={(wahl) => setzeAntwort({ typ: 'schrift_ar', wahl })}
        sprache={sprache}
        ziffern={ziffern}
        markeRichtig={g.richtigeAntwort}
        markeFalsch={g.deineAntwort}
      />
    </div>
  );
}
