'use client';

import { lazy, startTransition, Suspense, useEffect, useRef, useState } from 'react';
import type { Lektion } from '@/lib/lernapp/aufgaben/schema';
import { waehleKarten } from '@/lib/lernapp/engine/kartenwahl';
import type { EreignisEntwurf } from '@/lib/lernapp/ereignisse/typen';
import type { Ziffern } from '@/lib/lernapp/format';
import type { KursSlug, Oberflaeche } from '@/lib/lernapp/kurse';
import { type Profil, profilBereich, type Speicher } from '@/lib/lernapp/lokal/db';
import { ladeVerzeichnis } from '@/lib/lernapp/lokal/vorrat';
import { beimOeffnen, nachHandlung } from '@/lib/lernapp/oberflaeche/abgleich';
import { einstellungsSpeicher } from '@/lib/lernapp/oberflaeche/einstellungen';
import { frischAbgeleitet, meldeStand, vorhandenesProfil } from '@/lib/lernapp/oberflaeche/geraet';
import { baueWiederholung, einheitDerKarte } from '@/lib/lernapp/oberflaeche/wiederholung';
import type { Paket } from '@/lib/lernapp/paket/typen';
import type { AbschlussAnzeige } from '../AbschlussInhalt';
import { LadeTafel } from '../LadeTafel';
import { Leerfeld } from '../Leerfeld';
import type { MeldenTexte, SpielerOptionen, SpielerTexte } from '../typen';
import { allesGeschrieben, type EreignisKette, melde, neueKette, useAusgangVorladen } from './ausgang';
import { nachDerLektion, SpielerGrenze } from './UebenInsel';

const ladeSpieler = () => import('../Spieler');
const Spieler = lazy(() => ladeSpieler().then((m) => ({ default: m.Spieler })));
/**
 * Was erst die Wiederholung braucht – volle Prüfung der Pakete (Zod) – als eigener Chunk, nur geladen, wenn es Karten zu
 * wiederholen gibt (TBT der Route, KERN 4.0 §9): Ohne fällige Karten lädt die Seite kein Zod. Der Ausgang der Ereignisse
 * kommt erst mit der ersten Handlung (`./ausgang.ts`).
 */
const ladeTeile = () => import('@/lib/lernapp/lokal/pakete');

export type WiederholenTexte = { leer: string; laedt: string; nichtVerfuegbar: string };

type Zustand =
  | { art: 'laedt' }
  | { art: 'leer' }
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
 * Wiederholen (PLAN §3.1, §4; ADR 0038 Nr. 3): Kartenwahl aus dem lokalen Stand des Kurses (fällige zuerst, dann schwache;
 * `waehleKarten`), Aufgaben dazu aus den Einheitenpaketen (`baueWiederholung`), gespielt mit dem Spieler als Lektion der Art
 * `wiederholung` (XP: 1 je 2 Karten). Ohne Karten ein freundlicher Leerzustand, ohne Druck. Zod, Ausgang und Spieler
 * kommen erst, wenn Karten gewählt sind (eigene Chunks).
 */
export function WiederholenInsel({
  ui,
  kurs,
  texte,
  spielerTexte,
  lernpfad,
  spracherkennung = false,
  melden,
}: {
  ui: Oberflaeche;
  kurs: KursSlug;
  texte: WiederholenTexte;
  spielerTexte: SpielerTexte;
  lernpfad: { adresse: string; text: string };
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

  useEffect(() => {
    let aktiv = true;
    async function laden(): Promise<Zustand> {
      const { sp, profil } = await vorhandenesProfil();
      if (!profil) return { art: 'leer' };
      const p = await frischAbgeleitet(sp, profil);
      const karten = (await sp.alle('karten', profilBereich(p.id))).filter((k) => k.karte.startsWith(`${kurs}:`));
      const gewaehlt = waehleKarten(karten, { jetzt: new Date() });
      if (!gewaehlt.length) return { art: 'leer' };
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
    void laden()
      .catch((): Zustand => ({ art: 'fehlt' }))
      // Spieler und erste Aufgabe in Zeitscheiben zeichnen (Übergang): kein langer Block auf dem Hauptfaden (TBT, KERN 4.0 §9)
      .then((neu) => aktiv && startTransition(() => setZ(neu)));
    void beimOeffnen().catch(() => undefined);
    return () => {
      aktiv = false;
    };
  }, [kurs, ui]);
  useAusgangVorladen(z.art === 'bereit');

  const fehlt = <Leerfeld lage="lose" text={texte.nichtVerfuegbar} weg={lernpfad} />;
  if (z.art === 'laedt') return <LadeTafel text={texte.laedt} />;
  // nichts fällig: Die Wand ist fertig
  if (z.art === 'leer') return <Leerfeld lage="fertig" text={texte.leer} weg={lernpfad} />;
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
