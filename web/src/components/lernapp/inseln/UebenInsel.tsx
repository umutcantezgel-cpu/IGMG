'use client';

import { useSearchParams } from 'next/navigation';
import { Component, lazy, type ReactNode, startTransition, Suspense, useEffect, useRef, useState } from 'react';
import type { Lektion } from '@/lib/lernapp/aufgaben/schema';
import type { EreignisEntwurf } from '@/lib/lernapp/ereignisse/typen';
import type { Ziffern } from '@/lib/lernapp/format';
import { istRichtung, type KursSlug, type Oberflaeche } from '@/lib/lernapp/kurse';
import { type Profil, profilBereich, type Speicher } from '@/lib/lernapp/lokal/db';
import { ladePaketKopf, ladeVerzeichnis, nachgeben, paketKopfImVorrat } from '@/lib/lernapp/lokal/vorrat';
import { beimOeffnen, nachHandlung } from '@/lib/lernapp/oberflaeche/abgleich';
import { einstellungsSpeicher } from '@/lib/lernapp/oberflaeche/einstellungen';
import { geraet, heute, meldeStand, merkeWeiter } from '@/lib/lernapp/oberflaeche/geraet';
import { einheitDerLektion, naechsteEinheit, naechsteLektion } from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import type { AbschlussAnzeige } from '../AbschlussInhalt';
import { EntwurfHinweis } from '../EntwurfHinweis';
import type { KursStand } from '../teppich/Knuepfmoment';
import type { MeldenTexte, SchreibabgabeTexte, SpielerOptionen, SpielerTexte } from '../typen';
import { allesGeschrieben, type EreignisKette, melde, neueKette, useAusgangVorladen } from './ausgang';

/** Spieler als eigener Chunk (KERN 4.0 §9: erst in der Lektion); Übungstypen lädt er selbst per `import()`. */
const ladeSpieler = () => import('../Spieler');
const Spieler = lazy(() => ladeSpieler().then((m) => ({ default: m.Spieler })));
/**
 * Was erst die Lektion braucht – volle Prüfung der gespielten Lektion (Zod, `ladeLektion`) – als eigener Chunk, beim Öffnen
 * parallel zu Gerät, Einstellungen und Kursverzeichnis geladen: Die Seite selbst bleibt klein (LCP, TBT). Der Ausgang der
 * Ereignisse kommt erst mit der ersten Handlung (`./ausgang.ts`). `lektion.ts` statt `pakete.ts` (Stufe C N8): ohne
 * `PaketSchema`, Bündel-Leser und Koran-Verzeichnis; der Koran-Pfad lädt `pakete.ts` (`ladeKoranLektion`).
 */
const ladeLektionsteile = () => import('@/lib/lernapp/lokal/lektion');
const ladeKoranTeile = () => import('@/lib/lernapp/lokal/pakete');

export type UebenTexte = {
  laedt: string;
  ohneLektion: string;
  nichtVerfuegbar: string;
  /** Wissenskurs in der Vorschau (L3-E22): Hinweis über dem Spieler, wenn die Lektion ein ungeprüfter Entwurf ist */
  entwurfTitel: string;
  entwurfText: string;
};

/**
 * Nach einer Lektion bzw. Wiederholung: Ableitung neu (FSRS erst jetzt, eigener Chunk, KERN 4.0 §9) und – parallel
 * geladen – die Anzeige von Tagesziel, Serie und neuen Abzeichen (eigener Chunk). Fehlt die Anzeige (ohne Netz und ohne
 * Vorrat), bleibt der Abschluss des Spielers ohne sie; die Ableitung ist trotzdem gespeichert.
 */
export async function nachDerLektion(sp: Speicher, profil: string): Promise<AbschlussAnzeige | null> {
  const anzeige = import('../AbschlussInhalt').then(
    (m) => m.AbschlussInhalt,
    () => null,
  );
  const { leiteAbNachLektion } = await import('@/lib/lernapp/lokal/ableitung');
  const stand = await leiteAbNachLektion(sp, profil, heute());
  const Anzeige = await anzeige;
  return Anzeige ? { stand, Anzeige } : null;
}

/** Fängt einen fehlgeschlagenen Abruf des Spieler-Chunks (ohne Netz und ohne Vorrat). */
export class SpielerGrenze extends Component<{ ersatz: ReactNode; children: ReactNode }, { fehler: boolean }> {
  state = { fehler: false };
  static getDerivedStateFromError() {
    return { fehler: true };
  }
  render() {
    return this.state.fehler ? this.props.ersatz : this.props.children;
  }
}

type Bereit = {
  art: 'bereit';
  sp: Speicher;
  profil: Profil;
  lektion: Lektion;
  /** nächste Lektion nach dem Abschluss („Weiter lernen“), sonst `null` */
  folge: () => Promise<Pick<Lektion, 'schluessel' | 'titel'> | null>;
  ziffern: Ziffern;
  /** Einstellungen „Hörübungen aus“ und „Sprechübungen aus“ (KERN 4.0 §8) */
  optionen: Omit<SpielerOptionen, 'spracherkennung'>;
  /** nächste Einheit auf das Gerät holen – erst wenn der Hauptfaden frei ist, nicht im Block der ersten Aufgabe */
  vorladen?: () => Promise<unknown>;
  /** Wissenskurs: Die Lektion ist ein ungeprüfter Entwurf (Vorschau, L3-E22) – Hinweis über dem Spieler */
  entwurf?: boolean;
  /** Kursverzeichnis und Einheit der Lektion für den Teppich am Ende (nicht im Koran-Kurs) */
  kursstand?: Pick<KursStand, 'verzeichnis' | 'einheit'>;
};
type Zustand = { art: 'laedt' } | { art: 'ohne' } | { art: 'fehlt' } | Bereit;

/**
 * Üben (PLAN §3.1, ADR 0038/0039): liest die Lektion aus `?l=` (statische Hülle, `useSearchParams` unter Suspense), sucht ihre
 * Einheit im Kursverzeichnis und lädt das Einheitenpaket (Vorrat zuerst, sonst Netz mit Prüfung des Hashs). Der Spieler meldet
 * Ereignisse; sie landen der Reihe nach im Ausgang (`haengeAn`). Am Ende: Ableitung neu (mit Tagesziel, Serie und neuen
 * Abzeichen für den Abschlussbildschirm, L7-01), „Weiter lernen“ auf die nächste Lektion, Abgleich nur mit gebundenem Konto. Die nächste Einheit wird automatisch gespeichert (ADR 0039 Nr. 12).
 * Koran-Arabisch (L6-05) lädt aus seinem eigenen Verzeichnis je Sprache der Bedeutungen (`ladeKoranLektion`): nur
 * vollständig freigegebene Lektionen `koran_wort`, ohne Audio.
 */
export function UebenInsel({
  ui,
  kurs,
  texte,
  spielerTexte,
  lernpfad,
  spracherkennung = false,
  melden,
  schreibabgabe,
}: {
  ui: Oberflaeche;
  kurs: KursSlug;
  texte: UebenTexte;
  spielerTexte: SpielerTexte;
  lernpfad: { adresse: string; text: string };
  /** Schalter `lernapp_sprechen` (Spracherkennung im Browser) */
  spracherkennung?: boolean;
  /** Texte von „Fehler melden“, nur mit Schalter `lernapp_meldungen` (sonst kein Knopf) */
  melden?: MeldenTexte;
  /** Texte der Schreibabgabe an die Lehrkraft, nur mit Schalter `lernapp_gruppen` (sonst kein Angebot; L5-03) */
  schreibabgabe?: SchreibabgabeTexte;
}) {
  const l = useSearchParams().get('l');
  const [z, setZ] = useState<Zustand>({ art: 'laedt' });
  const kette = useRef<EreignisKette>(neueKette());
  // „Zum Lernpfad“ erst, wenn Ereignisse und Ableitung gespeichert sind (sonst ginge ein sofortiger Wechsel verloren)
  const [gesichert, setGesichert] = useState(false);
  // Tagesziel, Serie und neue Abzeichen für den Abschlussbildschirm (aus der Ableitung nach der Lektion)
  const [abschluss, setAbschluss] = useState<AbschlussAnzeige | null>(null);

  useEffect(() => {
    let aktiv = true;
    async function laden(): Promise<Zustand> {
      if (!l) return { art: 'ohne' };
      void ladeSpieler().catch(() => undefined);
      if (kurs === 'koran') {
        // Koran-Arabisch (L6-05): eigenes Verzeichnis je Sprache der Bedeutungen (in der arabischen Oberfläche gibt es den Kurs nicht)
        if (ui === 'ar') return { art: 'fehlt' };
        const [{ sp, profil }, e, { ladeKoranLektion }] = await Promise.all([
          geraet(ui),
          einstellungsSpeicher(ui).laden(),
          ladeKoranTeile(),
        ]);
        const k = await ladeKoranLektion(ui, l);
        if (!k) return { art: 'fehlt' };
        await merkeWeiter(sp, profil.id, { kurs, lektion: k.lektion.schluessel });
        return {
          art: 'bereit',
          sp,
          profil,
          lektion: k.lektion,
          folge: async () => (k.naechste ? { schluessel: k.naechste } : null),
          ziffern: e.ziffern,
          optionen: { hoeren: e.hoeren, sprechen: e.sprechen },
        };
      }
      const [{ sp, profil }, e, v, { ladeLektion }] = await Promise.all([
        geraet(ui),
        einstellungsSpeicher(ui).laden(),
        ladeVerzeichnis(kurs),
        ladeLektionsteile(),
      ]);
      const einheit = v && v.kurs === kurs ? v.einheiten.find((x) => x.schluessel === einheitDerLektion(v, l)) : undefined;
      // voll geprüft wird nur die gespielte Lektion (Stufe C N8: das ganze Paket kostete den Hauptfaden zu viel, TBT)
      const gefunden = v && einheit ? await ladeLektion(sp, kurs, einheit, l) : null;
      if (!v || !einheit || !gefunden) return { art: 'fehlt' };
      const { paket, lektion } = gefunden;
      const vermerk = paket.wissen?.[lektion.schluessel];
      await merkeWeiter(sp, profil.id, { kurs, lektion: lektion.schluessel, ...(lektion.titel ? { titel: lektion.titel } : {}) });
      const naechste = naechsteEinheit(v, einheit.schluessel);
      return {
        art: 'bereit',
        sp,
        profil,
        lektion,
        folge: async () => {
          const folgeEinheit = naechsteEinheit(v, paket.einheit.schluessel);
          const folgePaket = folgeEinheit ? await paketKopfImVorrat(kurs, folgeEinheit) : null;
          return naechsteLektion(paket, lektion.schluessel, folgePaket);
        },
        ziffern: e.ziffern,
        optionen: { hoeren: e.hoeren, sprechen: e.sprechen },
        kursstand: { verzeichnis: v, einheit: einheit.schluessel },
        entwurf: Boolean(vermerk && 'entwurf' in vermerk && vermerk.entwurf),
        // die nächste Einheit automatisch speichern (ADR 0039 Nr. 12): nur im Kopf geprüft, voll erst beim Spielen
        ...(naechste ? { vorladen: () => ladePaketKopf(sp, kurs, naechste) } : {}),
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
  }, [l, kurs, ui]);
  useAusgangVorladen(z.art === 'bereit');
  const vorladen = z.art === 'bereit' ? z.vorladen : undefined;
  useEffect(() => {
    if (!vorladen) return;
    let aktiv = true;
    void nachgeben().then(() => aktiv && vorladen().catch(() => null));
    return () => {
      aktiv = false;
    };
  }, [vorladen]);

  const zurueck = (
    <a href={lernpfad.adresse} className="inline-flex min-h-11 items-center font-bold underline-offset-4 hover:underline">
      {lernpfad.text}
    </a>
  );
  if (z.art !== 'bereit') {
    const text = z.art === 'laedt' ? texte.laedt : z.art === 'ohne' ? texte.ohneLektion : texte.nichtVerfuegbar;
    return (
      <div className="flex flex-col items-start gap-4 p-5 flaeche md:p-8">
        <p className="text-18">{text}</p>
        {z.art === 'laedt' ? null : zurueck}
      </div>
    );
  }

  const { sp, profil, lektion, folge, kursstand } = z;
  const meldeEreignis = (e: EreignisEntwurf) => melde(kette.current, sp, profil, e);
  const fertig = async () => {
    await allesGeschrieben(kette.current, sp, profil);
    // geschaffte Lektionen vor und nach der Ableitung: Was dazukommt, knüpft der Abschluss am Teppich des Kurses an
    const geschafft = async () => new Set((await sp.alle('lektionen', profilBereich(profil.id))).map((x) => x.lektion));
    const vorher = await geschafft();
    const ende = await nachDerLektion(sp, profil.id);
    if (ende && kursstand) ende.kurs = { ...kursstand, vorher, nachher: await geschafft() };
    const weiter = await folge();
    await merkeWeiter(
      sp,
      profil.id,
      weiter ? { kurs, lektion: weiter.schluessel, ...(weiter.titel ? { titel: weiter.titel } : {}) } : null,
    );
    meldeStand();
    setAbschluss(ende);
    setGesichert(true);
    void nachHandlung().catch(() => undefined);
  };

  const spieler = (
    <SpielerGrenze
      ersatz={
        <div className="flex flex-col items-start gap-4 p-5 flaeche md:p-8">
          <p className="text-18">{texte.nichtVerfuegbar}</p>
          {zurueck}
        </div>
      }
    >
      <Suspense fallback={<p className="text-18 text-tinte-2">{texte.laedt}</p>}>
        <Spieler
          key={lektion.schluessel}
          lektion={lektion}
          texte={spielerTexte}
          sprache={ui}
          ziffern={z.ziffern}
          onEreignis={meldeEreignis}
          onFertig={() => void fertig().catch(() => setGesichert(true))}
          zurueckHref={gesichert ? lernpfad.adresse : undefined}
          optionen={{ ...z.optionen, spracherkennung }}
          melden={melden ? { kurs, texte: melden } : undefined}
          abgabe={schreibabgabe && istRichtung(kurs) ? { kurs, texte: schreibabgabe } : undefined}
          abschluss={abschluss}
          teppich={Boolean(kursstand)}
        />
      </Suspense>
    </SpielerGrenze>
  );
  if (!z.entwurf) return spieler;
  // Vorschau des Wissenskurses (L3-E22): deutlich als ungeprüfter Entwurf gekennzeichnet, vor der ersten Aufgabe
  return (
    <div className="flex flex-col gap-8">
      <EntwurfHinweis titel={texte.entwurfTitel} text={texte.entwurfText} kennung="lektion" />
      {spieler}
    </div>
  );
}
