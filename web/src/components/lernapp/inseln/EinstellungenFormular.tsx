'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { addiereTage, freieRuhetage, ruhezeitraeume } from '@/lib/lernapp/ereignisse/serie';
import { formatiere, intlSprache, type Ziffern } from '@/lib/lernapp/format';
import type { Oberflaeche, Sprache } from '@/lib/lernapp/kurse';
import {
  einstellungsSpeicher,
  ladeRuhetage,
  PAUSETAGE,
  pruefeRuhezeit,
  RUHEZEIT_HOECHSTENS,
  ruhezeitFelder,
  STANDARD_EINSTELLUNGEN,
  TAGESZIELE,
  trageRuhezeitEin,
  zielAus,
  zielSchluessel,
  type Einstellungen,
  type RuhezeitFehler,
} from '@/lib/lernapp/oberflaeche/einstellungen';
import { heute, STAND_GEAENDERT } from '@/lib/lernapp/oberflaeche/geraet';

export type EinstellungenTexte = {
  ausgang: string;
  ausgangText: string;
  ausgangWieOberflaeche: string;
  tagesziel: string;
  tageszielText: string;
  zielKeins: string;
  zielXp: string;
  zielLektionen: string;
  ziffern: string;
  ziffernText: string;
  ziffernArab: string;
  ziffernLatn: string;
  uebungen: string;
  hoeren: string;
  hoerenText: string;
  sprechen: string;
  sprechenText: string;
  serie: string;
  serieText: string;
  pausetage: string;
  ruhezeit: string;
  ruhezeitText: string;
  ruhezeitVon: string;
  ruhezeitBis: string;
  ruhezeitEintragen: string;
  ruhezeitEingetragen: string;
  ruhezeitFrei: string;
  ruhezeitListe: string;
  ruhezeitZeitraum: string;
  ruhezeitFehler: Record<RuhezeitFehler, string>;
  gespeichert: string;
  nichtGespeichert: string;
};

const DATUM = 'min-h-12 rounded-md border border-rand bg-weiss px-3 text-18';

function Gruppe({ id, titel, text, children }: { id: string; titel: string; text?: string; children: ReactNode }) {
  return (
    <fieldset aria-describedby={text ? `${id}-text` : undefined} className="einstellung">
      <legend className="float-start w-full font-display text-30 leading-ueberschrift font-bold">{titel}</legend>
      {text ? (
        <p id={`${id}-text`} className="text-18 leading-einleitung text-pretty text-tinte-2">
          {text}
        </p>
      ) : null}
      <div className="flex flex-col gap-6">{children}</div>
    </fieldset>
  );
}

/**
 * Ruhezeit (ADR 0043 Nr. 3): Zeitraum von–bis eintragen (Ereignis `pause`, höchstens 30 Tage am Stück und 30 Tage je
 * Kalenderjahr), vorher oder nachträglich. Geprüft wird vor dem Eintragen (`pruefeRuhezeit`); Fehler stehen als Text am
 * Feld (WCAG 3.3.1), betroffene Felder tragen `aria-invalid` und die Beschreibung, und der Fokus geht auf das erste
 * (WCAG 4.1.3: ohne Fokuswechsel bliebe der Fehler stumm). Die Bestätigung kommt in die eine Live-Region des Formulars
 * (`melde`). Eingetragene Zeiträume stehen als Liste darunter; das Protokoll nimmt nur Neues an, darum gibt es kein Entfernen.
 */
function Ruhezeit({
  ui,
  ziffern,
  texte,
  melde,
}: {
  ui: Oberflaeche;
  ziffern: Ziffern;
  texte: EinstellungenTexte;
  melde: (text: string) => void;
}) {
  const id = useId();
  // Lerntag und Ruhetage erst im Browser (die Hülle ist statisch vorgerendert und kennt weder Datum noch Gerät)
  const [stand, setStand] = useState<{ tage: string[]; jetzt: string } | null>(null);
  const [von, setVon] = useState('');
  const [bis, setBis] = useState('');
  const [fehler, setFehler] = useState<{ art: RuhezeitFehler; von: boolean; bis: boolean } | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const vonFeld = useRef<HTMLInputElement>(null);
  const bisFeld = useRef<HTMLInputElement>(null);
  const lade = useCallback(
    () =>
      void ladeRuhetage().then(
        (tage) => setStand({ tage, jetzt: heute() }),
        () => setStand({ tage: [], jetzt: heute() }),
      ),
    [],
  );
  useEffect(() => {
    lade();
    window.addEventListener(STAND_GEAENDERT, lade);
    return () => window.removeEventListener(STAND_GEAENDERT, lade);
  }, [lade]);

  const tage = stand?.tage ?? [];
  const jetzt = stand?.jetzt;
  const datum = new Intl.DateTimeFormat(intlSprache(ui, ziffern), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  /** Höchstzahl der Tage in den Ziffern der Oberfläche */
  const mitTagen = (text: string) => formatiere(text, { n: RUHEZEIT_HOECHSTENS }, ui, ziffern);
  const zeige = (tag: string) => datum.format(new Date(`${tag}T00:00:00Z`));
  const jahr = jetzt?.slice(0, 4);
  const zeitraeume = jahr ? ruhezeitraeume(tage).filter((z) => z.bis >= `${jahr}-01-01`) : [];

  async function eintragen() {
    const f = pruefeRuhezeit(von, bis, jetzt ?? heute(), tage);
    const felder = f ? { art: f, ...ruhezeitFelder(f, von, bis) } : null;
    // erst rendern (aria-invalid, Beschreibung), dann fokussieren: der Screenreader liest Feld, Zustand und Fehlertext
    flushSync(() => setFehler(felder));
    if (felder) {
      (felder.von ? vonFeld : bisFeld).current?.focus();
      return;
    }
    setLaeuft(true);
    const ok = await trageRuhezeitEin(ui, von, bis);
    setLaeuft(false);
    if (ok) {
      setVon('');
      setBis('');
    }
    melde(ok ? texte.ruhezeitEingetragen : texte.nichtGespeichert);
    lade();
  }

  return (
    <div className="flex flex-col gap-3 bg-sand p-4 md:p-6">
      <h3 id={`${id}-titel`} className="text-20 font-bold">
        {texte.ruhezeit}
      </h3>
      <p className="text-16 text-tinte-2">{mitTagen(texte.ruhezeitText)}</p>
      <p className="min-h-6 text-16">
        {jahr ? formatiere(texte.ruhezeitFrei, { n: freieRuhetage(tage, jahr, RUHEZEIT_HOECHSTENS) }, ui, ziffern) : null}
      </p>
      <div role="group" aria-labelledby={`${id}-titel`} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-16 font-bold">
          {texte.ruhezeitVon}
          <input
            ref={vonFeld}
            type="date"
            value={von}
            min={jetzt ? addiereTage(jetzt, -366) : undefined}
            max={jetzt ? addiereTage(jetzt, 366) : undefined}
            onChange={(e) => setVon(e.target.value)}
            aria-invalid={fehler?.von ? true : undefined}
            aria-describedby={fehler?.von ? `${id}-fehler` : undefined}
            className={DATUM}
          />
        </label>
        <label className="flex flex-col gap-1 text-16 font-bold">
          {texte.ruhezeitBis}
          <input
            ref={bisFeld}
            type="date"
            value={bis}
            min={von || (jetzt ? addiereTage(jetzt, -366) : undefined)}
            max={jetzt ? addiereTage(jetzt, 366) : undefined}
            onChange={(e) => setBis(e.target.value)}
            aria-invalid={fehler?.bis ? true : undefined}
            aria-describedby={fehler?.bis ? `${id}-fehler` : undefined}
            className={DATUM}
          />
        </label>
        <button
          type="button"
          onClick={() => void eintragen()}
          disabled={laeuft}
          className="min-h-12 druck rounded-pill bg-gruen-950 px-6 text-18 font-bold text-weiss hover:bg-gruen-800 disabled:bg-linie disabled:text-tinte-2"
        >
          {texte.ruhezeitEintragen}
        </button>
      </div>
      {fehler ? (
        <p id={`${id}-fehler`} className="text-16 font-bold text-fehler">
          {mitTagen(texte.ruhezeitFehler[fehler.art])}
        </p>
      ) : null}
      {zeitraeume.length ? (
        <div className="flex flex-col gap-1">
          <p className="text-16 font-bold">{texte.ruhezeitListe}</p>
          <ul className="flex flex-col gap-1 text-16">
            {zeitraeume.map((z) => (
              <li key={z.von}>{formatiere(texte.ruhezeitZeitraum, { von: zeige(z.von), bis: zeige(z.bis) }, ui, ziffern)}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Einstellungen auf dem Gerät (PLAN §3.1, ADR 0037 Nr. 7, ADR 0043 Nr. 2–3, KERN 4.0 §7–§8): Ausgangssprache, Tagesziel,
 * Serie (Pausetage je Woche 0–3, Ruhezeit), Ziffern (nur in der arabischen Oberfläche), Hör- und Sprechübungen. Jede Änderung wird sofort gespeichert (kein
 * Absenden, kein Kontextwechsel – WCAG 3.2.2) und in einer Live-Region bestätigt; jede Meldung ist ein neuer Knoten darin,
 * damit auch dieselbe Meldung ein zweites Mal angesagt wird (`melde`). Formular ohne JavaScript bleibt
 * lesbar; gespeichert wird im Protokoll des Profils auf dem Gerät (Ereignis `einstellung` bzw. `tagesziel`, kein Netz;
 * mit gebundenem Konto gleicht der Abgleich sie ab).
 */
export function EinstellungenFormular({
  ui,
  texte,
  sprachen,
}: {
  ui: Oberflaeche;
  texte: EinstellungenTexte;
  /** Ausgangssprachen mit Eigennamen (in ihrer Sprache) */
  sprachen: { sprache: Sprache; eigenname: string; dir: 'ltr' | 'rtl' }[];
}) {
  const [e, setE] = useState<Einstellungen>(STANDARD_EINSTELLUNGEN);
  const [meldung, setMeldung] = useState<{ text: string; nr: number } | null>(null);
  const melde = useCallback((text: string) => setMeldung((m) => ({ text, nr: (m?.nr ?? 0) + 1 })), []);
  const speicher = useMemo(() => einstellungsSpeicher(ui), [ui]);
  useEffect(() => {
    let aktiv = true;
    const laden = () => void speicher.laden().then((neu) => aktiv && setE(neu));
    laden();
    // ein Abgleich kann Einstellungen eines anderen Geräts bringen
    window.addEventListener(STAND_GEAENDERT, laden);
    return () => {
      aktiv = false;
      window.removeEventListener(STAND_GEAENDERT, laden);
    };
  }, [speicher]);

  const aendern = (teil: Partial<Einstellungen>) => {
    const neu = { ...e, ...teil };
    setE(neu);
    void speicher.speichern(neu).then((ok) => melde(ok ? texte.gespeichert : texte.nichtGespeichert));
  };

  const zahlSprache = (z: Ziffern = e.ziffern) => intlSprache(ui, z);
  const zielText = (schluessel: string) => {
    const ziel = zielAus(schluessel);
    if (!ziel || ziel.art === 'kein') return texte.zielKeins;
    return formatiere(ziel.art === 'xp' ? texte.zielXp : texte.zielLektionen, { n: ziel.wert }, ui, e.ziffern);
  };

  return (
    <div className="flex flex-col">
      <Gruppe id="ausgang" titel={texte.ausgang} text={texte.ausgangText}>
        <div className="wahl">
          <label>
            <input type="radio" name="ausgang" checked={e.ausgang === null} onChange={() => aendern({ ausgang: null })} />
            {texte.ausgangWieOberflaeche}
          </label>
          {sprachen.map((s) => (
            <label key={s.sprache}>
              <input
                type="radio"
                name="ausgang"
                value={s.sprache}

                checked={e.ausgang === s.sprache}
                onChange={() => aendern({ ausgang: s.sprache })}
              />
              <span lang={s.sprache} dir={s.dir}>
                {s.eigenname}
              </span>
            </label>
          ))}
        </div>
      </Gruppe>

      <Gruppe id="tagesziel" titel={texte.tagesziel} text={texte.tageszielText}>
        <div className="wahl">
          {TAGESZIELE.map((z) => {
            const schluessel = zielSchluessel(z);
            return (
              <label key={schluessel}>
                <input
                  type="radio"
                  name="tagesziel"
                  value={schluessel}

                  checked={zielSchluessel(e.tagesziel) === schluessel}
                  onChange={() => aendern({ tagesziel: z })}
                />
                {zielText(schluessel)}
              </label>
            );
          })}
        </div>
      </Gruppe>

      <Gruppe id="serie" titel={texte.serie} text={texte.serieText}>
        <div className="wahl">
          {PAUSETAGE.map((n) => (
            <label key={n}>
              <input
                type="radio"
                name="pausetage"
                value={n}

                checked={e.pausetage === n}
                onChange={() => aendern({ pausetage: n })}
              />
              {formatiere(texte.pausetage, { n }, ui, e.ziffern)}
            </label>
          ))}
        </div>
        <Ruhezeit ui={ui} ziffern={e.ziffern} texte={texte} melde={melde} />
      </Gruppe>

      {ui === 'ar' ? (
        <Gruppe id="ziffern" titel={texte.ziffern} text={texte.ziffernText}>
          <div className="wahl">
            {(['oestlich', 'westlich'] as const).map((z) => (
              <label key={z}>
                <input
                  type="radio"
                  name="ziffern"
                  value={z}

                  checked={e.ziffern === z}
                  onChange={() => aendern({ ziffern: z })}
                />
                <span>
                  {z === 'oestlich' ? texte.ziffernArab : texte.ziffernLatn}{' '}
                  <span className="font-normal tabular-nums">({new Intl.NumberFormat(zahlSprache(z)).format(123)})</span>
                </span>
              </label>
            ))}
          </div>
        </Gruppe>
      ) : null}

      <Gruppe id="uebungen" titel={texte.uebungen}>
        <div className="grid gap-1.5 md:grid-cols-2">
          {(['hoeren', 'sprechen'] as const).map((art) => (
            <label
              key={art}
              className="grid cursor-pointer raster-symbol content-start items-center gap-x-3 gap-y-1 border-2 border-rand bg-weiss p-4 hover:border-tinte"
            >
              <input
                type="checkbox"
                name={art}

                checked={e[art]}
                aria-describedby={`${art}-text`}
                onChange={(ev) => aendern({ [art]: ev.target.checked })}
              />
              <span className="text-18 font-bold">{texte[art]}</span>
              <span id={`${art}-text`} className="col-start-2 text-16 text-tinte-2">
                {texte[art === 'hoeren' ? 'hoerenText' : 'sprechenText']}
              </span>
            </label>
          ))}
        </div>
      </Gruppe>

      <p role="status" className="min-h-6 text-18 font-bold text-gruen-800 not-empty:pb-4">
        {meldung ? <span key={meldung.nr}>{meldung.text}</span> : null}
      </p>
    </div>
  );
}
