'use client';

import { Check, Clock, type LucideIcon, Mail, Minus } from 'lucide-react';
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import { Speichergriff } from '@/components/verwaltung/Speichergriff';
import { useLeistenAbstand } from '@/components/verwaltung/speicherleiste';
import type { AnwesenheitsStatus } from '@/lib/lernen/termine';
import { klassen } from '@/lib/klassen';
import { speichereAnwesenheit } from '@/server/actions/unterricht';

export type AnwesenheitsTexte = {
  titel: string;
  status: Record<AnwesenheitsStatus, string>;
  fehlmeldung: string;
  speichern: string;
  gespeichert: string;
  fehler: string;
  alleAnwesend: string;
  zaehler: string;
  eingetragen: string;
};

type Zeile = { lernendeId: string; name: string; status: AnwesenheitsStatus; erfasst: boolean; fehlmeldung: boolean };
const REIHE: AnwesenheitsStatus[] = ['anwesend', 'verspaetet', 'entschuldigt', 'fehlt'];
/**
 * Gewählter Status (Sichtabnahme A-1): immer gefüllt, je Status eine eigene Farbe, weiße Schrift mit mindestens 4,5:1
 * (Grün 5,5 · Blau 7,2 · Braun 6,7 · Rot 6,6) und Häkchen – nie nur über die Farbe erkennbar.
 */
const FARBE: Record<AnwesenheitsStatus, string> = {
  anwesend: 'border-gruen-950 bg-gruen-950 text-weiss',
  verspaetet: 'border-info bg-info text-weiss',
  entschuldigt: 'border-warnung bg-warnung text-weiss',
  fehlt: 'border-fehler bg-fehler text-weiss',
};
/** Der gewählte Stand als Wort unter dem Namen (Telefon), in der Farbe seines Zeichens (≥ 4,5:1 auf Papier) */
const WORT: Record<AnwesenheitsStatus, string> = {
  anwesend: 'text-gruen-800',
  verspaetet: 'text-info',
  entschuldigt: 'text-warnung',
  fehlt: 'text-fehler',
};
/** Zeichen am Telefon; das Wort steht in der Legende, im Namen des Feldes und beim gewählten Stand unter dem Namen */
const ZEICHEN: Record<AnwesenheitsStatus, LucideIcon> = { anwesend: Check, verspaetet: Clock, entschuldigt: Mail, fehlt: Minus };
/** Nicht gewählt: Umriss mit Rand ≥ 3:1 (`rand` 3,65:1 auf Weiß). */
const UMRISS = 'border-rand bg-weiss text-tinte hover:border-gruen-700 hover:bg-gruen-50';

/**
 * Anwesenheit auf einem Bildschirm (B-23, Ziel 20 Sekunden): je Kind vier große Schalter, Fehlmeldungen der Eltern sind
 * vorbelegt. Ein Druck gibt sofort Rückmeldung (Häkchen zeichnet sich), gespeichert wird mit einem Knopf für alle.
 * Die Schalter stehen in einem festen Raster (A-2): ab 640 px vier gleiche Spalten, ab 1280 px neben dem Namen in fester
 * Breite – so stehen sie in allen Zeilen spaltengleich, das Häkchen liegt innerhalb der Schalterbreite. Am Telefon
 * (`.anwesenheit-*`, unterricht.css) ist jedes Kind eine Zeile: Name, daneben vier Zeichen; „Alle da“ und „Anwesenheit
 * speichern“ kleben über der Daumenleiste. „Eingetragen“ zählt, wer gespeichert, abgemeldet oder eben angetippt ist.
 * Der Knopf ist gefüllt, solange etwas offen ist (`Speichergriff`); danach steht daneben `weiter`, der Weg zur Gruppe.
 */
export function AnwesenheitErfassen({
  terminId,
  zeilen,
  texte,
  weiter,
}: {
  terminId: string;
  zeilen: Zeile[];
  texte: AnwesenheitsTexte;
  weiter?: ReactNode;
}) {
  const [stand, setStand] = useState<Record<string, AnwesenheitsStatus>>(() =>
    Object.fromEntries(zeilen.map((z) => [z.lernendeId, z.status])),
  );
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);
  const [sendet, setSendet] = useState(false);
  // Was zuletzt gespeichert wurde; fehlt noch ein Kind, ist auch die Vorbelegung noch nicht gespeichert
  const [gesichert, setGesichert] = useState<{ am?: number; inhalt: string | null }>(() => ({
    inhalt: zeilen.every((z) => z.erfasst) ? JSON.stringify(stand) : null,
  }));
  const offen = JSON.stringify(stand) !== gesichert.inhalt;
  const zurGruppe = Boolean(weiter && gesichert.am && !offen);
  const [eingetragen, setEingetragen] = useState<ReadonlySet<string>>(
    () => new Set(zeilen.filter((z) => z.erfasst || z.fehlmeldung).map((z) => z.lernendeId)),
  );
  const balken = useRef<HTMLDivElement>(null);
  useLeistenAbstand(balken);
  const anwesend = Object.values(stand).filter((s) => s === 'anwesend' || s === 'verspaetet').length;

  function waehle(id: string, status: AnwesenheitsStatus) {
    setStand((alt) => ({ ...alt, [id]: status }));
    setEingetragen((alt) => new Set(alt).add(id));
    setMeldung(null);
  }

  function alleDa() {
    setStand((s) => Object.fromEntries(Object.keys(s).map((id) => [id, s[id] === 'entschuldigt' ? 'entschuldigt' : 'anwesend'])));
    setEingetragen(new Set(zeilen.map((z) => z.lernendeId)));
    setMeldung(null);
  }

  async function speichern() {
    if (sendet) return;
    setSendet(true);
    setMeldung(null);
    const inhalt = JSON.stringify(stand);
    const r = await speichereAnwesenheit({
      terminId,
      eintraege: Object.entries(stand).map(([lernendeId, status]) => ({ lernendeId, status })),
    }).catch(() => null);
    setSendet(false);
    if (r?.ok) {
      setEingetragen(new Set(zeilen.map((z) => z.lernendeId)));
      setGesichert({ am: Date.now(), inhalt });
    }
    setMeldung(r?.ok ? { text: texte.gespeichert, fehler: false } : { text: texte.fehler, fehler: true });
  }

  return (
    <section aria-labelledby="anwesenheit-titel" className="flex flex-col gap-6 max-sm:gap-4">
      <div className="grid gap-1.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex justify-between gap-x-4 gap-y-6 bg-gruen-950 p-5 text-weiss max-sm:items-baseline max-sm:p-4 sm:flex-col md:p-7">
          <h2 id="anwesenheit-titel" className="text-30 leading-tight font-bold text-weiss max-sm:text-24">
            {texte.titel}
          </h2>
          <p className="font-display text-24 font-bold tabular-nums max-sm:text-20" aria-live="polite">
            {texte.zaehler.replace('{anwesend}', String(anwesend)).replace('{gesamt}', String(zeilen.length))}
          </p>
        </div>
        {/* Ein Stern je Kind: Wer da ist, leuchtet gold */}
        <div aria-hidden className="flex flex-wrap content-center gap-3 bg-zypresse p-5 max-sm:gap-2 max-sm:p-4 md:p-7">
          {zeilen.map((z) => {
            const s = stand[z.lernendeId];
            return (
              <span
                key={z.lernendeId}
                className={klassen(
                  'anwesenheit-stern size-12 sternform max-sm:size-10 md:size-16',
                  s === 'anwesend' ? 'bg-gold' : s === 'verspaetet' ? 'bg-minze' : 'scale-50 bg-weiss/40',
                )}
              />
            );
          })}
        </div>
      </div>
      <button
        type="button"
        onClick={alleDa}
        className="min-h-12 druck cursor-pointer self-start rounded-pill border-2 border-tinte px-6 font-bold text-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss max-sm:hidden"
      >
        {texte.alleAnwesend}
      </button>
      {/* Legende einmal für alle Zeilen; im Optionsfeld steht das Wort als Name */}
      <p aria-hidden className="anwesenheit-legende">
        {REIHE.map((s) => {
          const Zeichen = ZEICHEN[s];
          return (
            <span key={s}>
              <Zeichen className="size-5" />
              {texte.status[s]}
            </span>
          );
        })}
      </p>
      <ul className="flex flex-col divide-y-2 divide-tinte border-y-2 border-tinte max-sm:divide-y max-sm:divide-linie">
        {zeilen.map((z) => (
          <li
            key={z.lernendeId}
            className="anwesenheit-zeile flex flex-col gap-4 py-5 xl:flex-row xl:items-center xl:justify-between xl:gap-6"
          >
            <span className="flex min-w-0 items-center gap-4 max-sm:contents">
              <Sternmarke name={z.name} className="size-14 text-20 max-sm:size-9 max-sm:text-16" />
              <span className="flex min-w-0 flex-col max-sm:contents">
                <span className="anwesenheit-name text-24 leading-tight font-bold">{z.name}</span>
                <span aria-hidden className={klassen('anwesenheit-wort', WORT[stand[z.lernendeId] ?? 'anwesend'])}>
                  {texte.status[stand[z.lernendeId] ?? 'anwesend']}
                </span>
                {z.fehlmeldung ? <span className="anwesenheit-hinweis text-16 text-tinte-2">{texte.fehlmeldung}</span> : null}
              </span>
            </span>
            <fieldset className="anwesenheit-wahl grid gap-2 sm:grid-cols-4 xl:w-168 xl:shrink-0">
              <legend className="sr-only">{z.name}</legend>
              {REIHE.map((s) => {
                const an = stand[z.lernendeId] === s;
                const Zeichen = ZEICHEN[s];
                return (
                  <label
                    key={s}
                    className={klassen(
                      'flex min-h-14 min-w-0 druck cursor-pointer items-center justify-center gap-1.5 rounded-pill border-2 px-2 font-bold whitespace-nowrap transition duration-(--dauer-rueckmeldung) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gruen-950',
                      an ? FARBE[s] : UMRISS,
                    )}
                  >
                    <input
                      type="radio"
                      name={`a-${z.lernendeId}`}
                      value={s}
                      checked={an}
                      onChange={() => waehle(z.lernendeId, s)}
                      className="sr-only"
                    />
                    <Zeichen aria-hidden className="size-6 sm:hidden" />
                    {an ? (
                      <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0 max-sm:hidden">
                        <path
                          d="M5 12.5l4.5 4.5L19 7.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          pathLength={1}
                          className="linie-zeichnet"
                          style={{ '--dauer': 'var(--dauer-wechsel)' } as CSSProperties}
                        />
                      </svg>
                    ) : null}
                    <span className="anwesenheit-feldwort">{texte.status[s]}</span>
                  </label>
                );
              })}
            </fieldset>
          </li>
        ))}
      </ul>
      <div ref={balken} className="anwesenheit-balken">
        <p className="text-16 leading-tight font-bold text-balance tabular-nums sm:hidden" hidden={meldung !== null}>
          {texte.eingetragen.replace('{eingetragen}', String(eingetragen.size)).replace('{gesamt}', String(zeilen.length))}
        </p>
        {zurGruppe ? null : (
          <button
            type="button"
            onClick={alleDa}
            className="min-h-14 druck cursor-pointer rounded-pill border-2 border-tinte px-4 text-16 leading-tight font-bold whitespace-nowrap text-tinte sm:hidden"
          >
            {texte.alleAnwesend}
          </button>
        )}
        {/* Gesperrt nur über aria-disabled (Z-07 F-2, WCAG 2.4.3): Ein `disabled` nähme dem gedrückten Knopf den Fokus, er
            fiele auf <body>. So bleibt der Fokus auf dem Knopf, und „Gespeichert.“ wird über role=status angesagt. */}
        <Speichergriff
          type="button"
          gross
          ohneZeichen
          offen={offen}
          laeuft={sendet}
          gespeichert={gesichert.am}
          fertig={texte.gespeichert.replace(/\.$/, '')}
          onClick={() => void speichern()}
          className="max-sm:px-4 max-sm:text-16 max-sm:text-balance"
        >
          {texte.speichern}
        </Speichergriff>
        <p role="status" className={klassen('text-16 font-bold max-sm:leading-tight', meldung?.fehler ? 'text-fehler' : 'text-gruen-800')}>
          {meldung?.text}
        </p>
        {/* Nach dem Speichern kommt mit der Tabulatortaste als Nächstes der Weg zur Gruppe; am Telefon steht er statt „Alle da“ */}
        {zurGruppe ? <span className="grid max-sm:-order-1">{weiter}</span> : null}
      </div>
    </section>
  );
}
