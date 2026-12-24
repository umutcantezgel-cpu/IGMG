'use client';

import { lazy, startTransition, Suspense, useEffect, useRef, useState } from 'react';
import type { Lektion } from '@/lib/lernapp/aufgaben/schema';
import { waehleKarten } from '@/lib/lernapp/engine/kartenwahl';
import type { EreignisEntwurf } from '@/lib/lernapp/ereignisse/typen';
import type { Ziffern } from '@/lib/lernapp/format';
import { istRichtung, type KursSlug, type Oberflaeche, zerlegeRichtung } from '@/lib/lernapp/kurse';
import { type Profil, profilBereich, type Speicher } from '@/lib/lernapp/lokal/db';
import { ladeVerzeichnis } from '@/lib/lernapp/lokal/vorrat';
import { beimOeffnen, nachHandlung } from '@/lib/lernapp/oberflaeche/abgleich';
import { einstellungsSpeicher } from '@/lib/lernapp/oberflaeche/einstellungen';
import { frischAbgeleitet, liesWeiter, meldeStand, STAND_GEAENDERT, vorhandenesProfil } from '@/lib/lernapp/oberflaeche/geraet';
import { ladeNochEinmal, type NochEinmalStand } from '@/lib/lernapp/oberflaeche/nocheinmal';
import { baueWiederholung, einheitDerKarte } from '@/lib/lernapp/oberflaeche/wiederholung';
import type { Paket } from '@/lib/lernapp/paket/typen';
import type { AbschlussAnzeige } from '../AbschlussInhalt';
import { LadeTafel } from '../LadeTafel';
import { Leerfeld } from '../Leerfeld';
import { NaechsteRunde, Rundenkalender } from '../NaechsteRunde';
import { NochEinmal, type NochEinmalTexte } from '../NochEinmal';
import { type Rundentag, rundentage } from '../rundentage';
import type { MeldenTexte, SpielerOptionen, SpielerTexte } from '../typen';
import { allesGeschrieben, type EreignisKette, melde, neueKette, useAusgangVorladen } from './ausgang';
import { useRuhe } from './ruhe';
import { nachDerLektion, SpielerGrenze } from './UebenInsel';

const ladeSpieler = () => import('../Spieler');
const Spieler = lazy(() => ladeSpieler().then((m) => ({ default: m.Spieler })));
/**
 * Was erst die Wiederholung braucht – volle Prüfung der Pakete (Zod) – als eigener Chunk, nur geladen, wenn es Karten zu
 * wiederholen gibt (TBT der Route, KERN 4.0 §9): Ohne fällige Karten lädt die Seite kein Zod. Der Ausgang der Ereignisse
 * kommt erst mit der ersten Handlung (`./ausgang.ts`).
 */
const ladeTeile = () => import('@/lib/lernapp/lokal/pakete');

export type WiederholenTexte = { leer: string; nochEinmal: string; nochEinmalText: string; laedt: string; nichtVerfuegbar: string };

/** Keine Karte dran: wann es weitergeht, welche Lektion als nächste gemerkt ist und welche geschafften man noch einmal üben kann */
type Leer = {
  art: 'leer';
  tage: Rundentag[];
  weiter: { lektion: string; titel?: string } | null;
  nochmal?: NochEinmalStand;
  ziffern: Ziffern;
};

type Zustand =
  | { art: 'laedt' }
  | Leer
  | { art: 'fehlt' }
  | {
      art: 'bereit';
      sp: Speicher;
      profil: Profil;
      lektion: Lektion;
      ziffern: Ziffern;
      optionen: Omit<SpielerOptionen, 'spracherkennung'>;
    };

/**
 * Was nach dem Lesen dasteht: Eine Runde und ihr Ergebnis bleiben immer; scheitert erst das Nachlesen (`null`), bleibt auch der
 * Leerstand.
 */
export const nachDemLesen = (alt: Zustand, neu: Zustand | null): Zustand =>
  alt.art === 'bereit' ? alt : (neu ?? (alt.art === 'laedt' ? { art: 'fehlt' } : alt));

/**
 * Wiederholen (PLAN §3.1, §4; ADR 0038 Nr. 3): Kartenwahl aus dem lokalen Stand des Kurses (fällige zuerst, dann schwache;
 * `waehleKarten`), Aufgaben dazu aus den Einheitenpaketen (`baueWiederholung`), gespielt mit dem Spieler als Lektion der Art
 * `wiederholung` (XP: 1 je 2 Karten). Ohne Karten steht der ganze Rahmen der Seite (`useRuhe`) und darin, wann wieder etwas
 * dran ist (früheste `faellig` der Karten auf dem Gerät). Sind Lektionen geschafft, stehen sie als „Noch einmal“ da (Welle 23) –
 * im Wissenskurs und im Schrift-Vorkurs, die keine Karten haben, ist das die ganze Wiederholung. Dazu leise die nächste Lektion
 * und der Wortschatz, ohne Druck. Bis eine
 * Runde läuft, liest die Insel neu, wenn der Abgleich etwas gebracht hat oder die App wieder in den Vordergrund kommt. Zod,
 * Ausgang und Spieler kommen erst, wenn Karten gewählt sind (eigene Chunks).
 */
export function WiederholenInsel({
  ui,
  kurs,
  texte,
  spielerTexte,
  lernpfad,
  wortschatz,
  faelligText,
  lektionTexte,
  einleitung,
  spracherkennung = false,
  melden,
}: {
  ui: Oberflaeche;
  kurs: KursSlug;
  texte: WiederholenTexte;
  spielerTexte: SpielerTexte;
  lernpfad: { adresse: string; text: string };
  /** zweiter Weg, wenn gerade nichts dran ist; nur in Sprachkursen, andere Kurse haben dort keine Wörter */
  wortschatz: { adresse: string; text: string };
  /** „{n} Wiederholungen fällig“ (`heute.faellig`) */
  faelligText: string;
  /** „Lektion {n}“ und die Vermerke des Wissenskurses, wie im Lernpfad */
  lektionTexte: Omit<NochEinmalTexte, 'nochEinmal'>;
  /** was hier geübt wird (`wiederholen.text`) */
  einleitung: string;
  /** Schalter `lernapp_sprechen` (Spracherkennung im Browser) */
  spracherkennung?: boolean;
  /** Texte von „Fehler melden“, nur mit Schalter `lernapp_meldungen` (sonst kein Knopf) */
  melden?: MeldenTexte;
}) {
  const [z, setZ] = useState<Zustand>({ art: 'laedt' });
  const kette = useRef<EreignisKette>(neueKette());
  // „Zum Lernpfad“ erst, wenn Ereignisse und Ableitung gespeichert sind (sonst ginge ein sofortiger Wechsel verloren)
  const [gesichert, setGesichert] = useState(false);
  const [abschluss, setAbschluss] = useState<AbschlussAnzeige | null>(null);
  const laeuft = z.art === 'bereit';

  useEffect(() => {
    if (laeuft) return;
    let aktiv = true;
    let zuletzt = 0;
    async function laden(): Promise<Zustand> {
      const { sp, profil } = await vorhandenesProfil();
      if (!profil) return { art: 'leer', tage: [], weiter: null, ziffern: 'oestlich' };
      const p = await frischAbgeleitet(sp, profil);
      const karten = (await sp.alle('karten', profilBereich(p.id))).filter((k) => k.karte.startsWith(`${kurs}:`));
      const gewaehlt = waehleKarten(karten, { jetzt: new Date() });
      if (!gewaehlt.length) {
        const [{ ziffern }, gemerkt, nochmal] = await Promise.all([
          einstellungsSpeicher(ui).laden(),
          liesWeiter(sp, p.id),
          ladeNochEinmal(sp, p.id, kurs),
        ]);
        const offen = gemerkt?.kurs === kurs && !(await sp.lies('lektionen', [p.id, gemerkt.lektion])) ? gemerkt : null;
        return { art: 'leer', tage: rundentage(karten), weiter: offen, ziffern, ...(nochmal.lektionen.length ? { nochmal } : {}) };
      }
      void ladeSpieler().catch(() => undefined);
      const [v, { ladePaket }, e] = await Promise.all([ladeVerzeichnis(kurs), ladeTeile(), einstellungsSpeicher(ui).laden()]);
      const noetig = new Set(gewaehlt.map((k) => einheitDerKarte(k.karte)));
      const pakete: Paket[] = [];
      for (const einheit of v?.kurs === kurs ? v.einheiten : []) {
        if (!noetig.has(einheit.schluessel)) continue;
        const paket = await ladePaket(sp, kurs, einheit);
        if (paket) pakete.push(paket);
      }
      const lektion = baueWiederholung(kurs, gewaehlt, pakete);
      if (!lektion) return { art: 'fehlt' };
      return {
        art: 'bereit',
        sp,
        profil: p,
        lektion,
        ziffern: e.ziffern,
        optionen: { hoeren: e.hoeren, sprechen: e.sprechen },
      };
    }
    const lesen = () => {
      const lauf = ++zuletzt;
      void laden()
        .catch(() => null)
        .then((neu) => {
          // Überholt: Ein späteres Lesen kennt den neueren Stand
          if (!aktiv || lauf !== zuletzt) return;
          // Spieler und erste Aufgabe in Zeitscheiben zeichnen (Übergang): kein langer Block auf dem Hauptfaden (TBT, KERN 4.0 §9)
          startTransition(() => setZ((alt) => nachDemLesen(alt, neu)));
        });
    };
    // Im Hintergrund ist Zeit vergangen: „heute, 18:30“ kann inzwischen dran sein
    const sichtbar = () => {
      if (!document.hidden) lesen();
    };
    lesen();
    void beimOeffnen().catch(() => undefined);
    window.addEventListener(STAND_GEAENDERT, lesen);
    document.addEventListener('visibilitychange', sichtbar);
    return () => {
      aktiv = false;
      window.removeEventListener(STAND_GEAENDERT, lesen);
      document.removeEventListener('visibilitychange', sichtbar);
    };
  }, [kurs, laeuft, ui]);
  useAusgangVorladen(laeuft);
  useRuhe(z.art === 'laedt' ? null : laeuft);

  const fehlt = <Leerfeld lage="lose" text={texte.nichtVerfuegbar} weg={lernpfad} />;
  if (z.art === 'laedt') return <LadeTafel text={texte.laedt} />;
  if (z.art === 'leer') {
    const { tage, weiter, nochmal, ziffern } = z;
    const { weiterMit, weiterNaechste } = spielerTexte.spieler;
    const [vorTitel, nachTitel] = weiterMit.split('{titel}');
    const weg = weiter
      ? {
          adresse: `${lernpfad.adresse}/ueben?l=${encodeURIComponent(weiter.lektion)}`,
          text: weiter.titel ? (
            <span>
              {vorTitel}
              <span lang={istRichtung(kurs) ? zerlegeRichtung(kurs).ausgang : 'de'} dir="auto">
                {weiter.titel}
              </span>
              {nachTitel}
            </span>
          ) : (
            weiterNaechste
          ),
        }
      : lernpfad;
    const neben = tage.length && istRichtung(kurs) ? [wortschatz] : [];
    const runde = tage.length ? <NaechsteRunde tage={tage} faelligText={faelligText} ui={ui} ziffern={ziffern} /> : null;
    const bild = tage.length ? <Rundenkalender tage={tage} ui={ui} ziffern={ziffern} /> : undefined;
    if (nochmal)
      return (
        <Leerfeld
          lage="fertig"
          text={texte.nochEinmalText}
          knopf={
            <NochEinmal
              stand={nochmal}
              adresse={lernpfad.adresse}
              texte={{ ...lektionTexte, nochEinmal: texte.nochEinmal }}
              ui={ui}
              ziffern={ziffern}
            />
          }
          neben={[weg, ...neben]}
          bild={bild}
        >
          {runde}
        </Leerfeld>
      );
    return (
      // neues Gerät: erst die Vorzeichnung; sonst liegt die Wand
      <Leerfeld lage={tage.length ? 'fertig' : 'offen'} text={texte.leer} weg={weg} neben={neben} bild={bild}>
        {runde ?? (
          // neues Gerät: was hier einmal steht (am Telefon trägt der kleine Kopf den Satz nur für Vorleseprogramme)
          <p aria-hidden className="text-20 leading-einleitung text-pretty text-gruen-100 lg:hidden">
            {einleitung}
          </p>
        )}
      </Leerfeld>
    );
  }
  if (z.art === 'fehlt') return fehlt;

  const { sp, profil, lektion } = z;
  const meldeEreignis = (e: EreignisEntwurf) => melde(kette.current, sp, profil, e);
  const fertig = async () => {
    await allesGeschrieben(kette.current, sp, profil);
    const ende = await nachDerLektion(sp, profil.id);
    meldeStand();
    setAbschluss(ende);
    setGesichert(true);
    void nachHandlung().catch(() => undefined);
  };
  return (
    <SpielerGrenze ersatz={fehlt}>
      <Suspense fallback={<LadeTafel text={texte.laedt} />}>
        <Spieler
          lektion={lektion}
          texte={spielerTexte}
          sprache={ui}
          ziffern={z.ziffern}
          onEreignis={meldeEreignis}
          onFertig={() => void fertig().catch(() => setGesichert(true))}
          zurueckHref={gesichert ? lernpfad.adresse : undefined}
          optionen={{ ...z.optionen, spracherkennung }}
          melden={melden ? { kurs, texte: melden } : undefined}
          abschluss={abschluss}
        />
      </Suspense>
    </SpielerGrenze>
  );
}
