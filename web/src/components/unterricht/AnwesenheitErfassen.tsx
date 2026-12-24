'use client';

import { Check, ChevronDown, Clock, type LucideIcon, Mail, Minus } from 'lucide-react';
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Speichergriff } from '@/components/verwaltung/Speichergriff';
import { useLeistenAbstand } from '@/components/verwaltung/speicherleiste';
import { gleite } from '@/lib/gestaltung/gleiten';
import { ruhig, WECHSEL } from '@/lib/gestaltung/takt';
import { klassen } from '@/lib/klassen';
import { rufnamen, trennbar } from '@/lib/lernen/rufnamen';
import type { AnwesenheitsStatus } from '@/lib/lernen/termine';
import { speichereAnwesenheit } from '@/server/actions/unterricht';

export type AnwesenheitsTexte = {
  titel: string;
  antippen: string;
  alleZeigen: string;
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
 * Gewählter Status (Sichtabnahme A-1): immer gefüllt, je Status eine eigene Farbe, Schrift mit mindestens 4,5:1 und eigenem
 * Zeichen – nie nur über die Farbe erkennbar.
 */
const FARBE: Record<AnwesenheitsStatus, string> = {
  anwesend: 'border-gruen-950 bg-gruen-950 text-weiss',
  verspaetet: 'border-gruen-800 bg-minze text-tinte',
  entschuldigt: 'border-warnung bg-warnung text-weiss',
  fehlt: 'border-fehler bg-fehler text-weiss',
};
const ZEICHEN: Record<AnwesenheitsStatus, LucideIcon> = { anwesend: Check, verspaetet: Clock, entschuldigt: Mail, fehlt: Minus };
/** Nicht gewählt: Umriss mit Rand ≥ 3:1 (`rand` 3,65:1 auf Weiß). */
const UMRISS = 'border-rand bg-weiss text-tinte hover:border-gruen-700 hover:bg-gruen-50';

/** Wer später kommt, ist trotzdem da */
const istDa = (s: AnwesenheitsStatus) => s === 'anwesend' || s === 'verspaetet';

/**
 * Anwesenheit auf einem Bildschirm (B-23, Ziel 20 Sekunden; Lichterfeld, Welle 26): Je Kind leuchtet ein Stern, „Da“ ist
 * vorbelegt. Man tippt an, wer nicht da ist: Das Licht geht aus, der Stern trägt das Zeichen seines Stands, und das Kind steht
 * darunter mit den genaueren Angaben. Ab 1024 px steht dort die ganze Liste, auf schmaleren Geräten nur die Ausnahmen, bis
 * jemand „Alle Kinder zeigen“ tippt. Abmeldungen der Eltern sind schon dunkel. Gespeichert wird mit einem Knopf für alle; er ist
 * gefüllt, solange etwas offen ist (`Speichergriff`), danach steht daneben `weiter`, der Weg zur Gruppe. „Eingetragen“ zählt, wer
 * gespeichert, abgemeldet oder eben angetippt ist.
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
  const [alle, setAlle] = useState(false);
  const balken = useRef<HTMLDivElement>(null);
  const feld = useRef<HTMLUListElement>(null);
  const liste = useRef<HTMLUListElement>(null);
  const kurz = rufnamen(zeilen.map((z) => z.name));
  useLeistenAbstand(balken);
  const anwesend = Object.values(stand).filter(istDa).length;

  /** Die Liste ändert sich unter dem Feld: Zeilen kommen und gehen, der Rest rückt nach */
  const mitWeg = (tue: () => void) => gleite(liste.current, () => flushSync(tue));

  function waehle(id: string, status: AnwesenheitsStatus) {
    mitWeg(() => {
      setStand((alt) => ({ ...alt, [id]: status }));
      setEingetragen((alt) => new Set(alt).add(id));
      setMeldung(null);
    });
    // Ist das Kind wieder da, verschwindet seine Zeile unter dem Finger: Weiter geht es bei seinem Stern
    const zeile = liste.current?.querySelector(`[data-gleitet="${id}"]`);
    if (zeile?.contains(document.activeElement) && !zeile.getClientRects().length)
      feld.current?.querySelector<HTMLElement>(`[data-kind="${id}"]`)?.focus({ preventScroll: true });
  }

  function alleDa() {
    mitWeg(() => {
      setStand((s) => Object.fromEntries(Object.keys(s).map((id) => [id, s[id] === 'entschuldigt' ? 'entschuldigt' : 'anwesend'])));
      setEingetragen(new Set(zeilen.map((z) => z.lernendeId)));
      setMeldung(null);
    });
    if (ruhig()) return;
    // Das Licht läuft einmal durch die Reihen, bei großen Gruppen dichter: Nach 640 ms ist es überall
    const sterne = [...(feld.current?.querySelectorAll('[data-da] .anwesenheit-stern') ?? [])];
    const abstand = Math.min(30, WECHSEL / sterne.length);
    sterne.forEach((e, i) => e.animate({ scale: [1, 1.16, 1] }, { duration: WECHSEL, delay: i * abstand, easing: 'ease-in-out' }));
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
    <section aria-labelledby="anwesenheit-titel" className="anwesenheit">
      <div className="anwesenheit-feld bg-gruen-950 text-weiss">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="anwesenheit-titel" className="text-24 leading-tight font-bold text-weiss sm:text-30">
            {texte.titel}
          </h2>
          <p className="font-display text-20 font-bold tabular-nums sm:text-24" aria-live="polite">
            {texte.zaehler.replace('{anwesend}', String(anwesend)).replace('{gesamt}', String(zeilen.length))}
          </p>
        </div>
        <p className="text-18 text-pretty">{texte.antippen}</p>
        <ul ref={feld} className="anwesenheit-lichter">
          {zeilen.map((z, i) => {
            const s = stand[z.lernendeId];
            const da = istDa(s);
            const Zeichen = ZEICHEN[s];
            return (
              <li key={z.lernendeId}>
                <button
                  type="button"
                  data-kind={z.lernendeId}
                  data-da={da ? '' : undefined}
                  aria-pressed={da}
                  onClick={() => waehle(z.lernendeId, da ? (z.fehlmeldung ? 'entschuldigt' : 'fehlt') : 'anwesend')}
                  className="anwesenheit-licht"
                >
                  <span
                    aria-hidden
                    className={klassen(
                      'anwesenheit-stern font-display text-24 leading-none font-bold sternform',
                      s === 'anwesend' ? 'bg-gold text-tinte' : s === 'verspaetet' ? 'bg-minze text-tinte' : 'bg-weiss/20 text-weiss',
                    )}
                  >
                    {s === 'anwesend' ? (
                      Array.from(z.name.trim())[0]?.toLocaleUpperCase('tr')
                    ) : (
                      <Zeichen aria-hidden strokeWidth={2.75} className="size-7" />
                    )}
                  </span>
                  <span aria-hidden className="anwesenheit-ruf">
                    {trennbar(kurz[i])}
                  </span>
                  <span className="sr-only">{`${z.name}: ${texte.status.anwesend}`}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={alleDa}
          className="min-h-12 druck cursor-pointer self-start rounded-pill border-2 border-weiss px-6 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-gruen-950 max-lg:hidden"
        >
          {texte.alleAnwesend}
        </button>
      </div>
      <ul ref={liste} id="anwesenheit-liste" data-alle={alle ? '' : undefined} className="anwesenheit-liste">
        {zeilen.map((z) => (
          <li
            key={z.lernendeId}
            data-gleitet={z.lernendeId}
            data-ausnahme={stand[z.lernendeId] === 'anwesend' ? undefined : ''}
            className="anwesenheit-zeile"
          >
            <span className="flex min-w-0 flex-col">
              <span className="text-20 leading-tight font-bold wrap-anywhere">{z.name}</span>
              {z.fehlmeldung ? <span className="text-16 text-tinte-2">{texte.fehlmeldung}</span> : null}
            </span>
            <fieldset className="anwesenheit-wahl">
              <legend className="sr-only">{z.name}</legend>
              {REIHE.map((s) => {
                const an = stand[z.lernendeId] === s;
                const Zeichen = ZEICHEN[s];
                return (
                  <label
                    key={s}
                    className={klassen(
                      'relative flex min-h-12 min-w-0 druck cursor-pointer items-center justify-center gap-1.5 rounded-pill border-2 px-2 text-16 font-bold whitespace-nowrap transition duration-(--dauer-rueckmeldung) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gruen-950 max-[23rem]:px-1 sm:min-h-14 sm:text-18',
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
                    {!an ? null : s === 'anwesend' ? (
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
                    ) : (
                      <Zeichen aria-hidden className="size-5 shrink-0 max-sm:hidden" />
                    )}
                    {texte.status[s]}
                  </label>
                );
              })}
            </fieldset>
          </li>
        ))}
      </ul>
      <button
        type="button"
        aria-expanded={alle}
        aria-controls="anwesenheit-liste"
        onClick={() => mitWeg(() => setAlle(!alle))}
        className="anwesenheit-alle"
      >
        {texte.alleZeigen}
        <ChevronDown aria-hidden className="size-5 transition-[rotate] duration-(--dauer-wechsel) in-aria-expanded:rotate-180" />
      </button>
      <div ref={balken} className="anwesenheit-balken">
        <p className="text-16 leading-tight font-bold text-balance tabular-nums lg:hidden" hidden={meldung !== null}>
          {texte.eingetragen.replace('{eingetragen}', String(eingetragen.size)).replace('{gesamt}', String(zeilen.length))}
        </p>
        {zurGruppe ? null : (
          <button
            type="button"
            onClick={alleDa}
            className="min-h-14 druck cursor-pointer rounded-pill border-2 border-tinte px-4 text-16 leading-tight font-bold whitespace-nowrap text-tinte lg:hidden"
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
          className="max-sm:px-4 max-sm:text-16 max-sm:text-balance lg:min-w-72"
        >
          {texte.speichern}
        </Speichergriff>
        <p role="status" className={klassen('text-16 font-bold max-sm:leading-tight', meldung?.fehler ? 'text-fehler' : 'text-gruen-800')}>
          {meldung?.text}
        </p>
        {/* Nach dem Speichern kommt mit der Tabulatortaste als Nächstes der Weg zur Gruppe; unter 1024 px steht er statt „Alle da“ */}
        {zurGruppe ? <span className="grid max-lg:-order-1">{weiter}</span> : null}
      </div>
    </section>
  );
}
