'use client';

import '@/app/gestaltung/schloss.css';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { fuege, RIEGEL, type RingBuchstabe, type RingZeichen, riegelfolge, type Stellung } from '@/lib/elifbe/schloss';
import { fuelle } from './uebenTypen';

export type SchlossTexte = {
  einstellen: string;
  buchstabe: string;
  buchstabeVor: string;
  buchstabeZurueck: string;
  zeichen: string;
  zeichenVor: string;
  zeichenZurueck: string;
  aufschliessen: string;
  /** Mit `{silbe}` */
  offen: string;
  nurZeichen: string;
  nurBuchstabe: string;
  beides: string;
  /** Satz je Zahl der Riegel, die noch zu sind; die Stelle 0 bleibt ungenutzt */
  noch: string[];
  fertigTitel: string;
  fertigText: string;
  zuschliessen: string;
};

type Reihe = { name: string; bild: string; /** Wo das Zeichen zur Zeile steht */ lage: 'mitte' | 'oben' | 'unten'; dehnt?: true };

const ANFANG: Stellung = { b: 0, z: 0 };
const gleich = (a: Stellung, b: Stellung) => a.b === b.b && a.z === b.z;
const nie = () => () => undefined;
/** Jeden Tag andere sechs Silben, für alle dieselben; im gebauten HTML stehen die des Tages null */
const heute = () => Math.floor(Date.now() / 86_400_000);
const gebaut = () => 0;

/**
 * Buchstabenschloss (Welle 24): zwei Ringe, rechts der Buchstabe, links das Lesezeichen, darüber das Fenster mit der Silbe. Wer
 * dreht, sieht den Laut wechseln. Sechs Riegel halten die Tür zu; stimmt die Silbe, springt einer zurück, nach dem sechsten steht
 * die Tür offen. Keine Zeit, keine Punkte, es wird nichts gespeichert.
 */
export function Buchstabenschloss({
  buchstaben,
  zeichen,
  saat,
  nameLang,
  texte,
}: {
  buchstaben: RingBuchstabe[];
  zeichen: RingZeichen[];
  saat: number;
  nameLang?: string;
  texte: SchlossTexte;
}) {
  const [stellung, setStellung] = useState(ANFANG);
  const [runde, setRunde] = useState({ nr: 0, start: ANFANG });
  const [offen, setOffen] = useState(0);
  const [versuch, setVersuch] = useState<(Stellung & { gut: boolean; nr: number }) | null>(null);
  const tag = useSyncExternalStore(nie, heute, gebaut);
  const titel = useRef<HTMLHeadingElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);

  const folge = riegelfolge(buchstaben, zeichen.length, saat + tag * 31 + runde.nr * 977, runde.start);
  const silbe = (s: Stellung) => fuege(buchstaben[s.b]!, zeichen[s.z]!);
  const fertig = offen >= RIEGEL;
  // Beim Aufgehen bleibt die letzte Aufgabe auf der Tür stehen
  const soll = folge[Math.min(offen, RIEGEL - 1)]!;
  const jetzt = silbe(stellung);
  // Eine Rückmeldung gilt nur für die Stellung, zu der sie gehört
  const gilt = versuch && gleich(versuch, stellung) ? versuch : null;

  // Die Tür nimmt den Fokus mit: beim Aufgehen zur Überschrift dahinter, beim Zuschließen zurück zum Knopf
  useEffect(() => {
    if (fertig) titel.current?.focus({ preventScroll: true });
    else if (runde.nr) knopf.current?.focus({ preventScroll: true });
  }, [fertig, runde.nr]);

  const schliesseAuf = () => {
    const gut = gleich(stellung, soll);
    setVersuch({ ...stellung, gut, nr: (versuch?.nr ?? 0) + 1 });
    if (gut) setOffen(offen + 1);
    navigator.vibrate?.(gut ? [18, 40, 30] : [10, 40, 10]);
  };
  const schliesseZu = () => {
    setRunde({ nr: runde.nr + 1, start: stellung });
    setOffen(0);
    setVersuch(null);
  };

  const meldung = !gilt
    ? null
    : gilt.gut
      ? `${texte.offen} ${fertig ? '' : texte.noch[RIEGEL - offen]}`
      : stellung.b === soll.b
        ? texte.nurZeichen
        : stellung.z === soll.z
          ? texte.nurBuchstabe
          : texte.beides;
  const aufgabe = (
    <>
      <span lang={nameLang}>{buchstaben[soll.b]!.name}</span>
      {` + ${zeichen[soll.z]!.name}`}
    </>
  );

  return (
    <div data-taglicht data-offen={fertig || undefined} className="schloss-rahmen">
      <div aria-hidden className="schloss-taschen">
        {folge.map((_, i) => (
          <i key={i} data-offen={i < offen || undefined} />
        ))}
      </div>

      {fertig ? (
        <div className="schloss-licht">
          <h3 ref={titel} tabIndex={-1} className="text-36 font-bold outline-none md:text-display-2">
            {texte.fertigTitel}
          </h3>
          <p className="max-w-text text-20 text-pretty">{texte.fertigText}</p>
          <ol className="schloss-silben">
            {folge.map((s) => (
              <li key={s.b}>
                <span lang="ar" className="block buchstabe-form lg:buchstabe-gross lg:leading-loose">
                  {silbe(s).text}
                </span>
                <span className="block text-20 font-bold">{silbe(s).umschrift}</span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={schliesseZu}
            className="min-h-14 druck rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss hover:bg-gruen-800"
          >
            {texte.zuschliessen}
          </button>
        </div>
      ) : null}

      <div inert={fertig} className="schloss-tuer">
        <p className="schloss-aufgabe">
          <span className="flex flex-wrap items-baseline gap-x-3 text-20 md:text-24">
            {texte.einstellen}
            <strong className="font-display text-36 leading-tight text-gold md:text-48 lg:text-ziffer">{silbe(soll).umschrift}</strong>
          </span>
          <span className="block font-display text-20 leading-tight font-bold md:text-30 xl:text-48">{aufgabe}</span>
        </p>

        <div className="schloss-platte">
          <p aria-live="polite" className="schloss-fenster">
            <span lang="ar" className="schloss-silbe">
              {jetzt.text}
            </span>
            <span className="schloss-laut">{jetzt.umschrift}</span>
            <span aria-hidden className="schloss-linie" />
          </p>
          <Ring
            titel={texte.buchstabe}
            zurueck={texte.buchstabeZurueck}
            vor={texte.buchstabeVor}
            reihen={buchstaben.map((b) => ({ name: b.name, bild: b.zeichen, lage: 'mitte' }))}
            nameLang={nameLang}
            wert={stellung.b}
            onWahl={(b) => setStellung((s) => ({ ...s, b }))}
          />
          <Ring
            titel={texte.zeichen}
            zurueck={texte.zeichenZurueck}
            vor={texte.zeichenVor}
            reihen={zeichen.map((z) => ({ name: z.name, bild: z.bild, lage: z.unten ? 'unten' : 'oben', dehnt: z.dehnt }))}
            wert={stellung.z}
            onWahl={(z) => setStellung((s) => ({ ...s, z }))}
          />
        </div>

        <div className="schloss-meldung text-balance">
          <p role="status" className={gilt?.gut ? 'font-bold text-gold' : ''}>
            {meldung ? fuelle(meldung, { silbe: jetzt.umschrift }) : null}
            {gilt?.gut && !fertig ? (
              <span className="sr-only">
                {` ${texte.einstellen}: `}
                {aufgabe}
              </span>
            ) : null}
          </p>
          {/* Außerhalb der Meldung: Beim Drehen soll die Vorlesehilfe nur die Silbe nennen */}
          {meldung ? null : <p>{texte.noch[RIEGEL - offen]}</p>}
        </div>
        <button
          ref={knopf}
          type="button"
          onClick={schliesseAuf}
          className="schloss-knopf min-h-14 druck rounded-pill bg-gold px-8 text-20 font-bold text-tinte outline-weiss hover:bg-weiss"
        >
          {texte.aufschliessen}
        </button>

        <div aria-hidden className="schloss-riegel">
          {folge.map((_, i) => (
            <i key={i} data-offen={i < offen || undefined}>
              {/* Die Stange gleitet, ihr Inneres ruckelt: Jeder Fehlversuch setzt es neu ein, damit es wieder ruckelt */}
              <b>
                <u key={versuch?.nr} data-klemmt={(i === offen && versuch?.gut === false) || undefined} />
              </b>
            </i>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Ein Ring: drei Reihen einer Walze, gerollt wird im Browser (`scroll-snap`), gewählt ist die Reihe in der Mitte. Darunter liegen
 * gewöhnliche Optionsfelder, Pfeiltasten und Vorlesehilfen kommen damit von selbst.
 */
function Ring({
  titel,
  zurueck,
  vor,
  reihen,
  nameLang,
  wert,
  onWahl,
}: {
  titel: string;
  zurueck: string;
  vor: string;
  reihen: Reihe[];
  nameLang?: string;
  wert: number;
  onWahl: (i: number) => void;
}) {
  const gruppe = useId();
  const walze = useRef<HTMLDivElement>(null);
  /** Dorthin läuft der Ring gerade von selbst; was er unterwegs streift, ist nicht gewählt */
  const ziel = useRef<number | null>(null);
  const griff = useRef<{ y: number; oben: number; gezogen: boolean } | null>(null);
  const letzte = reihen.length - 1;

  const hoehe = (w: HTMLDivElement) => w.clientHeight / 3;
  const drehe = (i: number) => {
    const w = walze.current;
    if (!w) return;
    // Ein Ring hat kein Ende
    const n = (i + reihen.length) % reihen.length;
    ziel.current = n;
    onWahl(n);
    w.scrollTo({ top: n * hoehe(w) });
  };
  const gerollt = (w: HTMLDivElement) => {
    const s = w.scrollTop / hoehe(w);
    if (ziel.current !== null) {
      if (Math.abs(s - ziel.current) < 0.04) ziel.current = null;
      return;
    }
    const i = Math.min(letzte, Math.max(0, Math.round(s)));
    if (i === wert) return;
    onWahl(i);
    navigator.vibrate?.(8);
  };
  const lasseLos = () => {
    const w = walze.current;
    if (!w || !griff.current) return;
    const { gezogen } = griff.current;
    griff.current = null;
    if (!gezogen) return;
    delete w.dataset.zieht;
    drehe(Math.round(w.scrollTop / hoehe(w)));
  };

  const reihe = (r: Reihe) => (
    <span className="schloss-reihe-bild">
      <span aria-hidden lang="ar" data-lage={r.lage} data-dehnt={r.dehnt || undefined}>
        {r.bild}
      </span>
      <span lang={nameLang}>{r.name}</span>
    </span>
  );

  return (
    <div className="schloss-ring">
      <button type="button" tabIndex={-1} aria-label={zurueck} onClick={() => drehe(wert - 1)} className="schloss-dreh druck">
        <ChevronUp aria-hidden className="size-7" strokeWidth={2.5} />
      </button>
      <div className="schloss-walze">
        <div
          ref={walze}
          role="radiogroup"
          aria-label={titel}
          className="schloss-reihen"
          onScroll={(e) => gerollt(e.currentTarget)}
          onTouchStart={() => (ziel.current = null)}
          onWheel={() => (ziel.current = null)}
          // Mit der Maus lässt sich der Ring ziehen wie mit dem Finger
          onPointerDown={(e) => {
            if (e.pointerType === 'mouse' && e.button === 0)
              griff.current = { y: e.clientY, oben: e.currentTarget.scrollTop, gezogen: false };
          }}
          onPointerMove={(e) => {
            const g = griff.current;
            if (!g || (!g.gezogen && Math.abs(e.clientY - g.y) < 5)) return;
            if (!g.gezogen) {
              g.gezogen = true;
              ziel.current = null;
              e.currentTarget.dataset.zieht = '';
              e.currentTarget.setPointerCapture(e.pointerId);
            }
            e.currentTarget.scrollTop = g.oben + g.y - e.clientY;
          }}
          onPointerUp={lasseLos}
          onPointerCancel={lasseLos}
        >
          <div aria-hidden className="schloss-reihe" onClick={() => drehe(-1)}>
            {reihe(reihen[letzte]!)}
          </div>
          {reihen.map((r, i) => (
            <label key={r.name} className="schloss-reihe">
              <input type="radio" name={gruppe} checked={i === wert} onChange={() => drehe(i)} />
              {reihe(r)}
            </label>
          ))}
          <div aria-hidden className="schloss-reihe" onClick={() => drehe(0)}>
            {reihe(reihen[0]!)}
          </div>
        </div>
      </div>
      <button type="button" tabIndex={-1} aria-label={vor} onClick={() => drehe(wert + 1)} className="schloss-dreh druck">
        <ChevronDown aria-hidden className="size-7" strokeWidth={2.5} />
      </button>
    </div>
  );
}
