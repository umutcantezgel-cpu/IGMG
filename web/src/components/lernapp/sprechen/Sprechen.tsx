'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { SPRECH_TYPEN } from '@/lib/lernapp/aufgaben/hilfen';
import type { Note } from '@/lib/lernapp/bewertung';
import { MAX_AUFNAHME_MS, pruefePegel, type SprechErgebnis, zielWoerter } from '@/lib/lernapp/sprechen/auswertung';
import { type GeraetBefund, type LadeAusgang, pruefeGeraet, standNachLaden } from '@/lib/lernapp/sprechen/geraet';
import { ABTASTRATE, GESAMT_MB } from '@/lib/lernapp/sprechen/modell';
import { formatiere } from '@/lib/lernapp/format';
import { Anhoeren } from '../Anhoeren';
import { InhaltText } from '../InhaltText';
import { Ladeglas } from '../Ladeglas';
import { richtung } from '../typen';
import type { AufgabenProps } from '../typen';
import type { LaufendeAufnahme } from './aufnahme';
import { erhebeUmgebung, Erkennung, erkennbar, imVorrat, liesStand, merkeStand } from './erkennung';
import { Pegel, zeigePegel } from './Pegel';

/** Bewertung dieses Typs (lädt mit der Komponente, `lader.ts`). */
export { bewerteSprechen as bewerte } from '@/lib/lernapp/aufgaben/auswertung/sprechen';

/** Zustand der Spracherkennung auf diesem Gerät für diese Übung. */
type Modus =
  | { art: 'pruefen' }
  | { art: 'ohne'; grund: 'sprache' | 'aus' | 'geraet' | 'rueckfall' | 'gewaehlt' | 'fehler'; befund?: GeraetBefund }
  | { art: 'angebot'; befund: GeraetBefund }
  | { art: 'laedt'; anteil: number }
  | { art: 'probe' }
  | { art: 'bereit'; langsamS: number | null };

type Phase = 'start' | 'aufnahme' | 'verarbeitung' | 'ergebnis';

const KNOPF =
  'min-h-12 druck rounded-pill border-2 border-gruen-950 bg-weiss px-6 text-18 font-bold text-gruen-950 hover:bg-gruen-950 hover:text-weiss';
const HAUPT = 'min-h-12 druck rounded-pill bg-gruen-950 px-6 text-18 font-bold text-weiss hover:bg-gruen-800';
const LEISE =
  'min-h-12 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 hover:text-gruen-950 hover:decoration-current';
/**
 * Höchstlänge einer Aufnahme in Sekunden (ADR 0042, Fortschreibung S2: Schutz vor Halluzination). Stufe C N9b: vorher
 * angekündigt; als wesentliche Grenze von WCAG 2.2.1 ausgenommen (ENTSCHEIDUNGEN L3-E17: Erkennungsfenster, unbegrenzt
 * wiederholbar, „Ich kann gerade nicht sprechen“), keine Grenze für die Bedenkzeit.
 */
const SEKUNDEN = MAX_AUFNAHME_MS / 1000;

/**
 * Aufnahme (Mikrofon, Pegel, Umwandlung in PCM) erst mit dem Klick auf „Aufnehmen“ (Stufe C N6): Beginnt eine Lektion mit
 * der Sprechübung, zählt ihr Typ-Chunk zum Spieler-Budget (KERN §9, zusätzlich zur Hülle ≤ 60 KB).
 */
const ladeAufnahme = () => import('./aufnahme');

/**
 * Sprechübung (PLAN §4.2, ADR 0042 mit Fortschreibung S2/S5, KERN 4.0 §6 und §8):
 * - Zielsatz in seiner Sprache, optional Vorlage anhören und Übersetzung; „Aufnehmen“ per Taste (Enter/Leertaste), Pegel
 *   (B-35), höchstens 15 s, Ansagen in der Live-Region des Spielers. Die Höchstlänge steht sichtbar unter dem Knopf
 *   (`aria-describedby`), die Ansage beim Start nennt sie, und endet die Aufnahme von selbst, sagt die Übung das an – vor
 *   der folgenden Meldung in derselben Ansage, damit das Ergebnis sie nicht überschreibt (Stufe C N9b, KERN 4.0 §8: keine unangekündigte Zeitgrenze; Wiederholen bleibt jederzeit möglich; Einordnung zu
 *   WCAG 2.2.1 in ENTSCHEIDUNGEN L3-E17).
 * - Die Aufnahme bleibt im Arbeitsspeicher (eigene Aufnahme anhören über eine Objekt-Adresse); nach der Übung wird alles
 *   verworfen. Mikrofon nur auf `…/ueben` und `…/wiederholen`.
 * - Spracherkennung nur mit Schalter `lernapp_sprechen`, nur für de/tr, nach Gerätecheck und auf Wunsch geladen (Knopf mit
 *   Größe), danach Probelauf; Ergebnis nur als Markierung der Zielwörter („gut verständlich“ / „teilweise verstanden“),
 *   nie die Abschrift, keine Note.
 * - Schon geladen: Der Worker startet ohne Knopf nur, wenn das Modell noch im Vorrat liegt; sonst wieder das Angebot mit
 *   Größe (kein stilles Nachladen, ADR 0042 Fortschreibung Nr. 13).
 * - Keine Sackgasse (Mängelrunde 1 zu L3-E23): Dauerhaft gemerkt wird der Rückfall nur nach dem Probelauf. Wer die Übung
 *   während des Ladens verlässt, hinterlässt nichts (keine Ansage, kein Stand); ein Ladefehler (Netz, 429 der Ratenregel,
 *   Zeitgrenze) gilt nur für diese Übung, die nächste bietet das Laden wieder an (`standNachLaden`). Beim Laden steht
 *   „Ohne Sprachprüfung üben“ neben dem Streifenglas: Es bricht das Laden ab und hinterlässt ebenfalls nichts.
 * - Immer möglich: eigene Aufnahme anhören, vergleichen, selbst bewerten; „Ich kann gerade nicht sprechen“ überspringt
 *   diese und die übrigen Sprechübungen der Lektion ohne Wertung (wie „Ich kann gerade nicht hören“).
 */
export default function Sprechen({
  aufgabe,
  texte,
  weitere,
  sprache,
  ziffern,
  gesperrt,
  gibAb,
  melde,
  ueberspringe,
  optionen,
}: AufgabenProps<'sprechen'>) {
  const t = weitere.sprechen;
  const g = weitere.aufgaben2.gemeinsam;
  const id = useId();
  const ziel = aufgabe.vorgabe;
  const woerter = zielWoerter(ziel.text, ziel.sprache).anzeige;
  const f = (vorlage: string, werte?: Record<string, string | number>) => formatiere(vorlage, werte, sprache, ziffern);

  const [modus, setModus] = useState<Modus>({ art: 'pruefen' });
  const [phase, setPhase] = useState<Phase>('start');
  const pegelBalken = useRef<HTMLSpanElement>(null);
  const [eigene, setEigene] = useState<string | null>(null);
  const [ergebnis, setErgebnis] = useState<SprechErgebnis | null>(null);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [mikrofon, setMikrofon] = useState(true);
  const erkennung = useRef<Erkennung | null>(null);
  // Übung noch eingehängt? Nach dem Aushängen (Weiter, „Ich kann gerade nicht sprechen“, andere Seite) beendet das Aufräumen
  // den Worker; ein dadurch abgebrochenes Laden darf weder ansagen noch den gemerkten Stand ändern.
  const eingehaengt = useRef(false);
  const aufnahme = useRef<LaufendeAufnahme | null>(null);
  const eigeneAdresse = useRef<string | null>(null);
  const ergebnisTitel = useRef<HTMLHeadingElement>(null);
  // Fokus nicht verlieren, wenn ein Knopf verschwindet (Stufe C N9b, WCAG 2.4.3): „Aufnehmen“ → „Aufnahme beenden“, nach
  // „Ohne Sprachprüfung üben“, nach dem Laden der Sprachprüfung und nach „zu leise“ zurück auf „Aufnehmen“; ohne Mikrofon auf
  // die Selbstbewertung (Stufe C). Das Ziel steht erst nach dem nächsten Rendern im DOM: einige Bilder lang erneut versuchen.
  const aufnehmenKnopf = useRef<HTMLButtonElement>(null);
  const stoppKnopf = useRef<HTMLButtonElement>(null);
  const fokusAuf = (ziel: { current: HTMLElement | null }, rest = 10): void => {
    requestAnimationFrame(() => {
      if (ziel.current) ziel.current.focus();
      else if (rest > 0) fokusAuf(ziel, rest - 1);
    });
  };
  const fokusAufAufnehmen = () => fokusAuf(aufnehmenKnopf);
  const fokusAufErgebnis = () => fokusAuf(ergebnisTitel);
  // Ende nach 15 s von selbst (Zeitgeber in `aufnahme.ts`) statt mit „Aufnahme beenden“
  const vonSelbst = useRef(false);
  const [vonSelbstBeendet, setVonSelbstBeendet] = useState(false);
  // der Stopp nach 15 s läuft aus einer älteren Darstellung: den aktuellen Modus über eine Referenz lesen
  const modusJetzt = useRef(modus);
  useEffect(() => {
    modusJetzt.current = modus;
  }, [modus]);

  const sage = (text: string) => {
    setMeldung(text);
    melde(text);
  };

  // Gerätecheck und gemerkter Stand (ohne Netz); bei geladenem Modell startet der Worker im Hintergrund aus dem Vorrat –
  // aber nur, wenn die großen Dateien noch dort liegen (sonst lüde transformers.js ≈ 95 MB ohne Anzeige nach)
  useEffect(() => {
    let aktiv = true;
    async function pruefe() {
      if (!erkennbar(ziel.sprache)) return setModus({ art: 'ohne', grund: 'sprache' });
      if (!optionen.spracherkennung) return setModus({ art: 'ohne', grund: 'aus' });
      const stand = liesStand();
      if (stand.probe?.ergebnis === 'rueckfall') return setModus({ art: 'ohne', grund: 'rueckfall' });
      const befund = pruefeGeraet(await erhebeUmgebung());
      if (!aktiv) return;
      if (!befund.ok) return setModus({ art: 'ohne', grund: 'geraet', befund });
      // ohne Probelauf (abgebrochen) kein Start ohne Knopf: erst das Angebot, dann Laden aus dem Vorrat und Probelauf
      if (!stand.geladen || !stand.probe) return setModus({ art: 'angebot', befund });
      if (!(await imVorrat())) {
        if (!aktiv) return;
        merkeStand({ ...stand, geladen: false });
        return setModus({ art: 'angebot', befund });
      }
      if (!aktiv) return;
      try {
        const e = new Erkennung();
        erkennung.current = e;
        await e.laden();
        if (aktiv)
          setModus({ art: 'bereit', langsamS: stand.probe?.ergebnis === 'langsam' ? Math.round((stand.probe.ms ?? 0) / 1000) : null });
      } catch {
        if (aktiv) setModus({ art: 'ohne', grund: 'fehler' });
      }
    }
    void pruefe();
    return () => {
      aktiv = false;
    };
  }, [ziel.sprache, optionen.spracherkennung]);

  // Aufräumen: Worker beenden (Speicher frei), Aufnahme verwerfen
  useEffect(() => {
    eingehaengt.current = true;
    return () => {
      eingehaengt.current = false;
      erkennung.current?.beende();
      aufnahme.current?.abbrechen();
      if (eigeneAdresse.current) URL.revokeObjectURL(eigeneAdresse.current);
    };
  }, []);

  useEffect(() => {
    if (phase === 'ergebnis') ergebnisTitel.current?.focus();
    else if (phase === 'aufnahme') stoppKnopf.current?.focus();
  }, [phase]);

  async function ladeModell() {
    const e = erkennung.current ?? new Erkennung();
    erkennung.current = e;
    setModus({ art: 'laedt', anteil: 0 });
    // weder Übung verlassen noch „Ohne Sprachprüfung üben“ gewählt
    const gewollt = () => eingehaengt.current && erkennung.current === e;
    let ausgang: LadeAusgang;
    try {
      await e.laden((anteil) => setModus({ art: 'laedt', anteil }));
      if (gewollt()) {
        setModus({ art: 'probe' });
        sage(t.probe);
      }
      let ms: number | null = null;
      try {
        ms = await e.probe();
      } catch {
        ms = null;
      }
      ausgang = gewollt() ? { art: 'probe', ms } : { art: 'abgebrochen' };
    } catch {
      ausgang = gewollt() ? { art: 'ladefehler' } : { art: 'abgebrochen' };
    }
    // Übung verlassen oder Laden abgebrochen: nichts merken, nichts ansagen (der Worker ist schon beendet)
    if (ausgang.art === 'abgebrochen') return;
    const stand = standNachLaden(liesStand(), ausgang);
    merkeStand(stand);
    const urteil = stand.probe?.ergebnis;
    if (ausgang.art === 'ladefehler' || urteil === 'rueckfall') {
      e.beende();
      erkennung.current = null;
      setModus({ art: 'ohne', grund: ausgang.art === 'ladefehler' ? 'fehler' : 'rueckfall' });
      sage(ausgang.art === 'ladefehler' ? t.fehler : t.rueckfall);
    } else {
      const ms = ausgang.ms;
      setModus({ art: 'bereit', langsamS: urteil === 'langsam' && ms ? Math.round(ms / 1000) : null });
      sage(t.bereit);
    }
    fokusAufAufnehmen();
  }

  /** „Ohne Sprachprüfung üben“, vor dem Laden oder mittendrin */
  function uebeOhne() {
    const e = erkennung.current;
    erkennung.current = null;
    e?.beende();
    setModus({ art: 'ohne', grund: 'gewaehlt' });
    fokusAufAufnehmen();
  }

  async function aufnehmen() {
    let a: Awaited<ReturnType<typeof ladeAufnahme>>;
    try {
      a = await ladeAufnahme();
    } catch {
      // Nachladen gescheitert (ohne Netz, Einheit nicht offline gespeichert): das Mikrofon ist nicht der Grund, der Knopf bleibt
      return sage(texte.hoeren.keinNetz);
    }
    if (!a.mikrofonErlaubtHier(location.pathname)) {
      setMikrofon(false);
      fokusAufErgebnis();
      return sage(t.keinMikrofon);
    }
    try {
      setErgebnis(null);
      setVonSelbstBeendet(false);
      vonSelbst.current = false;
      aufnahme.current = await a.starteAufnahme({
        onPegel: (p) => zeigePegel(pegelBalken.current, p),
        onEnde: () => {
          vonSelbst.current = true;
          void beenden();
        },
      });
      setPhase('aufnahme');
      sage(f(t.laeuftAnsage, { s: SEKUNDEN }));
    } catch {
      setMikrofon(false);
      fokusAufErgebnis();
      sage(t.keinMikrofon);
    }
  }

  async function beenden() {
    const laufend = aufnahme.current;
    if (!laufend) return;
    aufnahme.current = null;
    const vonSelbstJetzt = vonSelbst.current;
    vonSelbst.current = false;
    setVonSelbstBeendet(vonSelbstJetzt);
    setPhase('verarbeitung');
    // Endete die Aufnahme von selbst, steht die Ansage vor der nächsten Meldung derselben Live-Region (Ergebnis, „zu leise“,
    // Fehler) – einzeln würde sie sofort überschrieben und von Screenreadern nicht gehört (Gegenprüfung 2 N9b)
    const grenze = vonSelbstJetzt ? f(t.grenzeErreicht, { s: SEKUNDEN }) : '';
    const mitGrenze = (meldungJetzt: string) => (grenze ? `${grenze} ${meldungJetzt}` : meldungJetzt);
    try {
      const a = await laufend.stopp();
      if (eigeneAdresse.current) URL.revokeObjectURL(eigeneAdresse.current);
      eigeneAdresse.current = URL.createObjectURL(a.blob);
      setEigene(eigeneAdresse.current);
      if (!pruefePegel(a.pcm, ABTASTRATE).ok) {
        setPhase('start');
        fokusAufAufnehmen();
        return sage(mitGrenze(t.zuLeise));
      }
      const e = erkennung.current;
      if (modusJetzt.current.art === 'bereit' && e && erkennbar(ziel.sprache)) {
        sage(mitGrenze(t.pruefung));
        try {
          const r = await e.erkenne(a.pcm, ziel.sprache, ziel.text);
          setErgebnis(r);
          sage(mitGrenze(t[r.status]));
        } catch {
          setModus({ art: 'ohne', grund: 'fehler' });
          sage(mitGrenze(t.fehler));
        }
      } else sage(grenze || t.beendet);
      setPhase('ergebnis');
    } catch {
      setPhase('start');
      setMikrofon(false);
      fokusAufErgebnis();
      sage(mitGrenze(t.keinMikrofon));
    }
  }

  const bewerte = (selbst: Note) => gibAb({ typ: 'sprechen', selbst });

  const anteil = modus.art === 'laedt' ? modus.anteil : 1;
  const mitErkennung = modus.art === 'bereit';
  const ohneText =
    modus.art === 'ohne'
      ? modus.grund === 'sprache'
        ? t.arabisch
        : modus.grund === 'rueckfall'
          ? t.rueckfall
          : modus.grund === 'fehler'
            ? t.fehler
            : modus.grund === 'geraet'
              ? t.nichtVerfuegbar
              : null
      : null;

  return (
    <div className="sprechraum">
      <section aria-labelledby={`${id}-ziel`} className="lerntafel sprechtafel">
        <h3 id={`${id}-ziel`} className="tafelmarke">
          {t.ziel}
        </h3>
        <p className="text-30 leading-ueberschrift font-bold text-balance md:text-36">
          <InhaltText inhalt={ziel} gross />
        </p>
        <Anhoeren audio={ziel.audio} texte={{ ...g, anhoeren: t.vorlage }} aus={!optionen.hoeren} />
        {aufgabe.uebersetzung ? (
          <details className="text-18">
            <summary className="min-h-12 cursor-pointer py-2.5 font-bold outline-weiss">{g.uebersetzung}</summary>
            <InhaltText inhalt={aufgabe.uebersetzung} />
          </details>
        ) : null}
      </section>

      {/* Spracherkennung: Angebot, Laden, Probelauf, Rückfall */}
      {modus.art === 'angebot' ? (
        <div className="flex flex-col gap-3">
          <p className="text-16">{t.ladenText}</p>
          {modus.befund.hinweise.map((h) => (
            <p key={h} className="text-16 text-tinte-2">
              {t.geraet[h]}
            </p>
          ))}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => void ladeModell()} className={KNOPF}>
              {f(t.laden, { mb: GESAMT_MB })}
            </button>
            <button type="button" onClick={uebeOhne} className={KNOPF}>
              {t.ohne}
            </button>
          </div>
        </div>
      ) : modus.art === 'laedt' || modus.art === 'probe' ? (
        <Ladeglas
          anteil={anteil}
          beschriftung={t.erkennen}
          wertText={modus.art === 'probe' ? t.probe : f(t.laedt, { prozent: Math.round(anteil * 100) })}
          stockt={t.stockt}
        >
          {modus.art === 'probe' ? (
            <p className="text-18 font-bold">{t.probe}</p>
          ) : (
            <>
              <p className="text-18 font-bold tabular-nums">{f(t.laedt, { prozent: Math.round(anteil * 100) })}</p>
              <p className="text-tinte-2 tabular-nums">{f(t.geladen, { mb: Math.round(anteil * GESAMT_MB), gesamt: GESAMT_MB })}</p>
              <button type="button" onClick={uebeOhne} className={LEISE}>
                {t.ohne}
              </button>
            </>
          )}
        </Ladeglas>
      ) : modus.art === 'bereit' && modus.langsamS ? (
        <p className="text-16 text-tinte-2">{f(t.langsam, { s: modus.langsamS })}</p>
      ) : ohneText ? (
        <div className="flex flex-col gap-1 text-16 text-tinte-2">
          <p>{ohneText}</p>
          {modus.art === 'ohne' && modus.befund
            ? modus.befund.maengel.map((m) => (
                <p key={m} className="ps-4">
                  {t.geraet[m]}
                </p>
              ))
            : null}
        </div>
      ) : null}

      {/* Aufnahme */}
      {gesperrt ? null : (
        <div className="flex flex-col gap-3">
          {phase === 'aufnahme' ? (
            <>
              <Pegel balken={pegelBalken} text={t.laeuft} />
              <button
                ref={stoppKnopf}
                type="button"
                onClick={() => void beenden()}
                aria-describedby={`${id}-grenze`}
                className={`${HAUPT} aufnahme aufnahme-laeuft`}
              >
                {t.stopp}
              </button>
            </>
          ) : phase === 'verarbeitung' ? (
            <p className="text-18">{t.pruefung}</p>
          ) : mikrofon ? (
            <button
              ref={aufnehmenKnopf}
              type="button"
              onClick={() => void aufnehmen()}
              disabled={modus.art === 'laedt' || modus.art === 'probe'}
              aria-describedby={`${id}-grenze`}
              className={`${phase === 'ergebnis' ? `${KNOPF} self-start` : `${HAUPT} aufnahme`} disabled:opacity-60`}
            >
              {phase === 'ergebnis' ? t.nochmal : t.aufnehmen}
            </button>
          ) : null}
          {phase === 'aufnahme' || (phase !== 'verarbeitung' && mikrofon) ? (
            <p id={`${id}-grenze`} className="text-16 text-tinte-2">
              {f(t.grenze, { s: SEKUNDEN })}
            </p>
          ) : null}
          {meldung && phase !== 'aufnahme' && modus.art !== 'probe' ? (
            <p aria-hidden className="text-16 text-tinte-2">
              {meldung}
            </p>
          ) : null}
        </div>
      )}

      {/* Ergebnis: nur die Wörter des Zielsatzes, nie die Abschrift */}
      {phase === 'ergebnis' || !mikrofon ? (
        <section aria-labelledby={`${id}-ergebnis`} className="flex flex-col gap-4">
          <h3 id={`${id}-ergebnis`} ref={ergebnisTitel} tabIndex={-1} className="text-20 font-bold outline-none">
            {ergebnis && mitErkennung ? t[ergebnis.status] : t.selbstVergleich}
          </h3>
          {/* mit Spracherkennung steht „von selbst geendet“ auch sichtbar beim Ergebnis (die Ansage nennt beides) */}
          {vonSelbstBeendet && ergebnis && mitErkennung ? <p className="text-16">{f(t.grenzeErreicht, { s: SEKUNDEN })}</p> : null}
          {ergebnis && mitErkennung ? (
            <>
              <ul aria-label={t.wortListe} lang={ziel.sprache} dir={richtung(ziel.sprache)} className="flex flex-wrap gap-2">
                {woerter.map((w, i) => {
                  const ok = ergebnis.treffer[i] ?? false;
                  return (
                    <li
                      key={i}
                      className={`inline-flex min-h-11 items-center gap-2 rounded-md border-2 px-3 text-20 ${ok ? 'border-gruen-700 bg-gruen-50 text-gruen-800' : 'border-warnung bg-warnung-toenung text-tinte'}`}
                    >
                      <span>{w}</span>
                      <span className="sr-only" lang={sprache} dir={richtung(sprache)}>
                        {ok ? t.erkannt : t.unsicher}
                      </span>
                      <span aria-hidden className="text-16 font-bold">
                        {ok ? '✓' : '?'}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="text-16 text-tinte-2">{t.hinweisMarkierung}</p>
            </>
          ) : null}
          {eigene ? (
            <div className="flex flex-col gap-2">
              <p className="text-16 font-bold">{t.eigeneAufnahme}</p>
              <audio controls src={eigene} className="w-full max-w-120" />
            </div>
          ) : null}
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-18 font-bold">{t.selbstFrage}</legend>
            <div className="flex flex-wrap gap-3">
              {(['nochmal', 'schwer', 'gut'] as const).map((n) => (
                <button key={n} type="button" onClick={() => bewerte(n)} disabled={gesperrt} className={n === 'gut' ? HAUPT : KNOPF}>
                  {t.selbst[n]}
                </button>
              ))}
            </div>
          </fieldset>
        </section>
      ) : null}

      {gesperrt ? null : (
        <button
          type="button"
          onClick={() => ueberspringe({ typen: SPRECH_TYPEN, meldung: t.uebersprungen })}
          className={`${LEISE} self-start`}
        >
          {t.kannNicht}
        </button>
      )}
    </div>
  );
}
