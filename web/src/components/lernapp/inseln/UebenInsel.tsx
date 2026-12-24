'use client';

import { useSearchParams } from 'next/navigation';
import { Component, lazy, type ReactNode, startTransition, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Lektion } from '@/lib/lernapp/aufgaben/schema';
import type { SitzungsStand } from '@/lib/lernapp/engine/sitzung';
import type { EreignisEntwurf } from '@/lib/lernapp/ereignisse/typen';
import type { Ziffern } from '@/lib/lernapp/format';
import { istRichtung, type KursSlug, type Oberflaeche } from '@/lib/lernapp/kurse';
import { type Profil, profilBereich, type Speicher } from '@/lib/lernapp/lokal/db';
import { ladePaketKopf, ladeVerzeichnis, nachgeben, type PaketKopf, paketKopfImVorrat } from '@/lib/lernapp/lokal/vorrat';
import { beimOeffnen, nachHandlung } from '@/lib/lernapp/oberflaeche/abgleich';
import { einstellungsSpeicher } from '@/lib/lernapp/oberflaeche/einstellungen';
import { geraet, heute, meldeStand, merkeWeiter } from '@/lib/lernapp/oberflaeche/geraet';
import { einheitDerLektion, naechsteEinheit, naechsteLektion } from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import { liesStand, merkeStand } from '@/lib/lernapp/oberflaeche/sitzungsstand';
import type { AbschlussAnzeige } from '../AbschlussInhalt';
import { EntwurfHinweis } from '../EntwurfHinweis';
import { LadeTafel } from '../LadeTafel';
import { Leerfeld } from '../Leerfeld';
import { merkeLernstand } from '../lernstand';
import type { KursStand } from '../teppich/Knuepfmoment';
import type { MeldenTexte, SchreibabgabeTexte, SpielerOptionen, SpielerTexte } from '../typen';
import { allesGeschrieben, type EreignisKette, melde, neueKette, useAusgangVorladen } from './ausgang';
import { useRuhe } from './ruhe';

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
  const tag = heute();
  const schonErreicht = (await sp.alle('tage', profilBereich(profil))).some((t) => t.tag === tag && t.erreicht);
  const stand = await leiteAbNachLektion(sp, profil, tag);
  const Anzeige = await anzeige;
  return Anzeige ? { stand: { ...stand, zielNeu: !schonErreicht }, Anzeige } : null;
}

/**
 * Für den Abschluss: die gespielten Aufgaben und wie viele jede Lektion der Einheit mit diesen Einstellungen hat, also Stücke ihr
 * Streifen im Teppich. Gewählt wie im Spieler; die Lektionen neben der gespielten sind im Kopf des Pakets ungeprüft, passt eine
 * nicht, zählt sie ein Stück.
 */
async function wasGespieltWird(paket: PaketKopf, lektion: Lektion, optionen: SpielerOptionen) {
  const [{ spielbar }, { starte }] = await Promise.all([ladeSpieler(), import('@/lib/lernapp/engine/sitzung')]);
  const aufgaben = (l: Lektion) => starte(spielbar(l, optionen).lektion).aufgaben;
  const lektionen = paket.lektionen.map((l) => {
    const roh = l as Partial<Lektion> & typeof l;
    return { schluessel: l.schluessel, stuecke: Array.isArray(roh.aufgaben) ? aufgaben(roh as Lektion).length : 1 };
  });
  return { lektionen, aufgaben: aufgaben(lektion) };
}

const schonGeschafft = async (sp: Speicher, profil: string, lektion: string): Promise<boolean> =>
  (await sp.alle('lektionen', profilBereich(profil))).some((x) => x.lektion === lektion);

/** Fängt einen fehlgeschlagenen Abruf des Spieler-Chunks (ohne Netz und ohne Vorrat). */
export class SpielerGrenze extends Component<{ ersatz: ReactNode; children: ReactNode }, { fehler: boolean }> {
  state = { fehler: false };
  static getDerivedStateFromError() {
    return { fehler: true };
  }
  componentDidCatch() {
    // Es läuft keine Übung mehr: Der Rahmen der Seite kommt zurück
    document.documentElement.removeAttribute('data-lektion');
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
  kursstand?: Pick<KursStand, 'verzeichnis' | 'einheit'> & { paket: PaketKopf };
  /** folgt ohne neues Laden der Seite auf eine andere Lektion */
  folgt?: boolean;
  /** unterbrochen: Hier geht es weiter (Welle 20) */
  stand: SitzungsStand | null;
  /** schon geschafft: Der Spieler mischt die Antworten neu */
  geuebt: boolean;
};
type Zustand = { art: 'laedt' } | { art: 'ohne' } | { art: 'fehlt' } | Bereit;

/** Was nach der letzten Aufgabe dazukommt; gehört zu einer Lektion, damit die nächste ohne neues Laden der Seite frisch beginnt */
type Ende = {
  lektion: string;
  naechste: Pick<Lektion, 'schluessel' | 'titel'> | null;
  /** Tagesziel, Serie und neue Abzeichen aus der Ableitung nach der Lektion */
  abschluss: AbschlussAnzeige | null;
  /** „Zum Lernpfad“ erst, wenn Ereignisse und Ableitung gespeichert sind (sonst ginge ein sofortiger Wechsel verloren) */
  gesichert: boolean;
};

/**
 * Üben (PLAN §3.1, ADR 0038/0039): liest die Lektion aus `?l=` (statische Hülle, `useSearchParams` unter Suspense), sucht ihre
 * Einheit im Kursverzeichnis und lädt das Einheitenpaket (Vorrat zuerst, sonst Netz mit Prüfung des Hashs). Der Spieler meldet
 * Ereignisse; sie landen der Reihe nach im Ausgang (`haengeAn`). Am Ende: Ableitung neu (mit Tagesziel, Serie und neuen
 * Abzeichen für den Abschlussbildschirm, L7-01), „Weiter: <Titel>“ zur nächsten Lektion ohne neues Laden der Seite (die
 * Adresse ändert sich, `useSearchParams` lädt sie), Abgleich nur mit gebundenem Konto. Die nächste Einheit wird automatisch
 * gespeichert (ADR 0039 Nr. 12).
 * Unterbrochen und wieder geöffnet, geht die Lektion an derselben Aufgabe weiter (Welle 20, `sitzungsstand.ts`).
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
  const [ende, setEnde] = useState<Ende | null>(null);
  /** Letzter Stand vor dem Ende: Was im ersten Versuch falsch war, steht unter den Wörtern der Lektion zuerst */
  const letzterStand = useRef<{ lektion: string; stand: SitzungsStand } | null>(null);
  /** Lektion, deren erste Aufgabe vorbei ist: Der Hinweis „Entwurf zur Prüfung“ wird zur Zeile */
  const [unterwegs, setUnterwegs] = useState<string | null>(null);
  /** Speichern nach der Lektion; der Wechsel zur nächsten wartet darauf */
  const sicherung = useRef<Promise<void>>(Promise.resolve());
  /** Zuletzt gezeigte Lektion: Folgt eine andere, beginnt sie oben, mit dem Fokus auf ihrer Überschrift */
  const vorige = useRef<string | null>(null);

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
          stand: liesStand(profil.id, k.lektion.schluessel),
          geuebt: await schonGeschafft(sp, profil.id, k.lektion.schluessel),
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
          const imPaket = naechsteLektion(paket, lektion.schluessel, null);
          if (imPaket) return imPaket;
          const folgeEinheit = naechsteEinheit(v, paket.einheit.schluessel);
          const folgePaket = folgeEinheit ? await paketKopfImVorrat(kurs, folgeEinheit) : null;
          return naechsteLektion(paket, lektion.schluessel, folgePaket);
        },
        ziffern: e.ziffern,
        optionen: { hoeren: e.hoeren, sprechen: e.sprechen },
        stand: liesStand(profil.id, lektion.schluessel),
        geuebt: await schonGeschafft(sp, profil.id, lektion.schluessel),
        kursstand: { verzeichnis: v, einheit: einheit.schluessel, paket },
        entwurf: Boolean(vermerk && 'entwurf' in vermerk && vermerk.entwurf),
        // die nächste Einheit automatisch speichern (ADR 0039 Nr. 12): nur im Kopf geprüft, voll erst beim Spielen
        ...(naechste ? { vorladen: () => ladePaketKopf(sp, kurs, naechste) } : {}),
      };
    }
    void laden()
      .catch((): Zustand => ({ art: 'fehlt' }))
      // Spieler und erste Aufgabe in Zeitscheiben zeichnen (Übergang): kein langer Block auf dem Hauptfaden (TBT, KERN 4.0 §9)
      .then((neu) => {
        if (!aktiv) return;
        const folgt = vorige.current !== null;
        startTransition(() => setZ(neu.art === 'bereit' ? { ...neu, folgt } : neu));
      });
    void beimOeffnen().catch(() => undefined);
    return () => {
      aktiv = false;
    };
  }, [l, kurs, ui]);
  useAusgangVorladen(z.art === 'bereit');
  useRuhe(z.art === 'laedt' ? null : z.art === 'bereit');
  const gezeigt = z.art === 'bereit' ? z.lektion.schluessel : null;
  useLayoutEffect(() => {
    if (!gezeigt) return;
    if (vorige.current && vorige.current !== gezeigt) window.scrollTo({ top: 0, behavior: 'instant' });
    vorige.current = gezeigt;
  }, [gezeigt]);
  const vorladen = z.art === 'bereit' ? z.vorladen : undefined;
  useEffect(() => {
    if (!vorladen) return;
    let aktiv = true;
    void nachgeben().then(() => aktiv && vorladen().catch(() => null));
    return () => {
      aktiv = false;
    };
  }, [vorladen]);

  if (z.art === 'laedt') return <LadeTafel text={texte.laedt} />;
  if (z.art !== 'bereit')
    return z.art === 'ohne' ? (
      <Leerfeld lage="offen" text={texte.ohneLektion} weg={lernpfad} />
    ) : (
      <Leerfeld lage="lose" text={texte.nichtVerfuegbar} weg={lernpfad} />
    );

  const { sp, profil, lektion, folge, kursstand } = z;
  const meldeEreignis = (e: EreignisEntwurf) => melde(kette.current, sp, profil, e);
  const fertig = async () => {
    // zuerst der Knopf: Er steht von Anfang an fest, gespeichert wird danach
    const naechste = await folge().catch(() => null);
    setEnde({ lektion: lektion.schluessel, naechste, abschluss: null, gesichert: false });
    await allesGeschrieben(kette.current, sp, profil);
    // gleich danach merken, wo es weitergeht: Ableitung und Abschluss laden eigene Chunks und können ohne Netz ausfallen
    await merkeWeiter(
      sp,
      profil.id,
      naechste ? { kurs, lektion: naechste.schluessel, ...(naechste.titel ? { titel: naechste.titel } : {}) } : null,
    );
    // geschaffte Lektionen vor und nach der Ableitung: Was dazukommt, knüpft der Abschluss am Teppich des Kurses an
    const geschafft = async () => new Set((await sp.alle('lektionen', profilBereich(profil.id))).map((x) => x.lektion));
    const vorher = await geschafft();
    const abschluss = await nachDerLektion(sp, profil.id);
    if (abschluss && kursstand) {
      const { paket, ...rest } = kursstand;
      const letzter = letzterStand.current?.lektion === lektion.schluessel ? letzterStand.current.stand : z.stand;
      // geht das schief (Chunk ohne Netz, Nachbarlektion passt nicht), fehlt nur der Teppich, nicht Tagesziel und Serie
      const gespielt = await wasGespieltWird(paket, lektion, { ...z.optionen, spracherkennung }).catch(() => null);
      if (gespielt)
        abschluss.kurs = {
          ...rest,
          lektion: lektion.schluessel,
          lektionen: gespielt.lektionen,
          vorher,
          nachher: await geschafft(),
          gespielt: {
            aufgaben: gespielt.aufgaben,
            urteile: letzter?.urteile ?? [],
            eintraege: paket.eintraege,
            ziel: paket.zielsprache,
            ausgang: paket.ausgangssprache,
            namen: spielerTexte.aufgaben2.schriftAr.namen,
          },
          ...(z.entwurf ? { entwurf: { titel: texte.entwurfTitel, text: texte.entwurfText } } : {}),
        };
    }
    meldeStand();
    // Ab jetzt gehört der Start der Lern-App „Heute“, schon vor dem ersten Zeichnen
    merkeLernstand(true);
    setEnde({ lektion: lektion.schluessel, naechste, abschluss, gesichert: true });
    void nachHandlung().catch(() => undefined);
  };
  const jetzt = ende?.lektion === lektion.schluessel ? ende : null;
  const zuLektion = (schluessel: string) => `${lernpfad.adresse}/ueben?l=${encodeURIComponent(schluessel)}`;
  const naechste = jetzt?.naechste;

  const spieler = (
    <SpielerGrenze ersatz={<Leerfeld lage="lose" text={texte.nichtVerfuegbar} weg={lernpfad} />}>
      <Suspense fallback={<LadeTafel text={texte.laedt} />}>
        <Spieler
          key={lektion.schluessel}
          lektion={lektion}
          texte={spielerTexte}
          sprache={ui}
          ziffern={z.ziffern}
          onEreignis={meldeEreignis}
          onFertig={() => {
            sicherung.current = fertig().catch(() =>
              setEnde((e) => ({ naechste: null, abschluss: null, ...e, lektion: lektion.schluessel, gesichert: true })),
            );
          }}
          zurueckHref={jetzt?.gesichert ? lernpfad.adresse : undefined}
          naechste={
            naechste
              ? {
                  adresse: zuLektion(naechste.schluessel),
                  titel: naechste.titel,
                  titelSprache: kursstand ? (kursstand.verzeichnis.ausgangssprache ?? kursstand.verzeichnis.zielsprache) : undefined,
                  oeffne: () => void sicherung.current.then(() => window.history.pushState(null, '', zuLektion(naechste.schluessel))),
                }
              : jetzt
                ? null
                : 'offen'
          }
          folgt={z.folgt}
          geuebt={z.geuebt}
          optionen={{ ...z.optionen, spracherkennung }}
          melden={melden ? { kurs, texte: melden } : undefined}
          abgabe={schreibabgabe && istRichtung(kurs) ? { kurs, texte: schreibabgabe } : undefined}
          abschluss={jetzt?.abschluss}
          teppich={Boolean(kursstand)}
          merken={{
            stand: z.stand,
            onStand: (stand) => {
              if (stand) {
                // Mit der Rückmeldung zählt `pos` schon weiter; vorbei ist die Aufgabe erst mit „Weiter“ oder übersprungen
                const davor = letzterStand.current;
                if (
                  stand.uebersprungen[stand.reihe[stand.pos - 1]!] ||
                  (davor?.lektion === lektion.schluessel && davor.stand.pos === stand.pos)
                )
                  setUnterwegs(lektion.schluessel);
                letzterStand.current = { lektion: lektion.schluessel, stand };
              }
              merkeStand(profil.id, lektion.schluessel, stand);
            },
            spaeterHref: lernpfad.adresse,
          }}
        />
      </Suspense>
    </SpielerGrenze>
  );
  if (!z.entwurf) return spieler;
  // Vorschau des Wissenskurses (L3-E22): deutlich als ungeprüfter Entwurf gekennzeichnet. Voll über der ersten Aufgabe und noch
  // einmal unter dem Ergebnis (`AbschlussInhalt`), dazwischen als Zeile unter dem Kopf; sie bleibt stehen, damit nichts rutscht
  const ohneAbschluss = Boolean(jetzt?.gesichert && !jetzt.abschluss?.kurs);
  const knapp = (Boolean(z.stand) || unterwegs === lektion.schluessel) && !ohneAbschluss;
  return (
    <div className="entwurf-uebung">
      <EntwurfHinweis titel={texte.entwurfTitel} text={texte.entwurfText} kennung="lektion" knapp={knapp} />
      {spieler}
    </div>
  );
}
