'use client';

import { ArrowRight, Check, ChevronDown, Lightbulb } from 'lucide-react';
import { type CSSProperties, type ReactNode, startTransition, useEffect, useRef, useState } from 'react';
import { abgeschlosseneStufen } from '@/lib/lernapp/ereignisse/stufen';
import { formatiere, intlSprache, zahl, type Ziffern } from '@/lib/lernapp/format';
import { richtung, type KursSlug, type Oberflaeche, type Sprache, type Stufe } from '@/lib/lernapp/kurse';
import { profilBereich, type PaketEintrag } from '@/lib/lernapp/lokal/db';
import { ladePaketKopf, ladeVerzeichnis, type PaketKopf, paketKopfImVorrat, raeumeAuf, speichereOffline } from '@/lib/lernapp/lokal/vorrat';
import { beimOeffnen } from '@/lib/lernapp/oberflaeche/abgleich';
import { einstellungsSpeicher } from '@/lib/lernapp/oberflaeche/einstellungen';
import { liesWeiter, STAND_GEAENDERT, speicher, vorhandenesProfil } from '@/lib/lernapp/oberflaeche/geraet';
import {
  type Abschnitt,
  abschnitte,
  aktuelleUndNaechste,
  aufgeklappteStufe,
  type Station,
  themaVon,
} from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import type { Verzeichnis, VerzeichnisEinheit } from '@/lib/lernapp/paket/typen';
import type de from '../../../../messages/lernapp/de.json';
import { LektionsArtMarke } from '../LektionsArtMarke';
import { istOfflineGespeichert, OfflineEinheit, OfflineStufe, type SeitenZustand, type StufeOfflineTexte } from '../OfflineEinheit';
import type { LernpfadGeruest } from '../geruest';
import { LEERWEG } from '../Leerfeld';
import { merkeLernstand } from '../lernstand';
import { bereiteOfflineVor, seitenStand } from '../offline';
import { Laeuferbild, Teppich, Webrahmen } from '../teppich/Knuepfbild';
import { KursTeppich } from '../teppich/KursTeppich';
import { type Anfang, Startbalken } from '../teppich/Startbalken';
import { BAND, feldSpalten, geknuepft } from '../teppich/muster';
import { LernStern } from '../Zeichen';

export type LernpfadTexte = StufeOfflineTexte & {
  leer: string;
  laedt: string;
  stufe: Record<Stufe, string>;
  einheit: string;
  fortschritt: string;
  lektion: string;
  geschafft: string;
  aktuell: string;
  /** im Startbalken, solange noch keine Lektion geschafft ist (Namensraum `kurse`) */
  ersteLektion: string;
  lektionenZeigen: string;
  /** Knopf einer zugeklappten Stufe: Stufe, Zahl ihrer Einheiten und Handlung („A1: 14 Einheiten zeigen“) */
  stufeZeigen: string;
  nichtGeladen: string;
  tipps: string;
  ungeprueft: string;
  /** Wissenskurs: „Nach hanefitischer Lehre; geprüft von zwei Gelehrten der Gemeinde am {datum}“ (ohne Namen, LM-20) */
  pruefvermerk: string;
  fuerKinder: string;
  /** Wissenskurs: Lektion mit einer Aussage zu einem strittigen Thema (ADR 0040 Nr. 4) */
  strittig: string;
  /** Wissenskurs: aufklappbarer Inhalt der Lektion „Inhalt der Lektion ({anzahl} Aussagen)“ */
  inhalt: string;
  /** Wissenskurs: Beschriftung der Quellenzeile je Aussage */
  quelle: string;
  /** Wissenskurs: Kennzeichnung einer Aussage zu einem strittigen Thema */
  strittigesThema: string;
  /** Vorschau des Wissenskurses (L3-E22): Vermerk einer Lektion, die noch nicht geprüft ist (statt des Prüfvermerks) */
  entwurfVermerk: string;
  /** Vorschau des Wissenskurses: Marke einer Einheit mit ungeprüften Entwürfen */
  einheitEntwurf: string;
};

/** Texte zu abgeschlossenen Stufen und Lektionsarten (Namensraum `ansichten.stufen`, L4-03). */
export type StufenTexte = (typeof de)['ansichten']['stufen'];

type Zustand =
  | { art: 'laedt' }
  /** Kurs noch nicht da: ohne Verbindung noch nicht auf dem Gerät, sonst in Vorbereitung */
  | { art: 'leer'; netz: boolean }
  | {
      art: 'bereit';
      v: Verzeichnis;
      abschnitte: Abschnitt[];
      offline: Map<string, PaketEintrag>;
      /** in diesem Kurs abgeschlossene Stufen (alle Prüfsteine der Stufe geschafft, `stufen.ts`) */
      fertig: ReadonlySet<string>;
      /** geschaffte Lektionen (Speicher `lektionen`), für das Neuberechnen ohne erneutes Laden */
      erledigt: ReadonlySet<string>;
      /** gemerkte Lektion dieses Kurses („Weiter lernen“) */
      weiter: string | null;
      /** Gerüst vom Server: Kurs wie auf einem neuen Gerät, solange Verzeichnis und Lernstand noch laden */
      geruest?: true;
    };

/**
 * Paketköpfe aus dem Vorrat (ohne Netz) für die Einheiten der genannten Stufen, die noch keinen Kopf haben. Ein Kopf heißt:
 * Paket lesen, SHA-256 prüfen und das ganze JSON parsen – deshalb nur für Stufen, die Stationen zeigen (Stufe C N8).
 */
async function koepfeAusDemVorrat(
  kurs: KursSlug,
  v: Verzeichnis,
  stufen: ReadonlySet<Stufe | null>,
  pakete: Map<string, PaketKopf>,
): Promise<void> {
  await Promise.all(
    v.einheiten
      .filter((e) => stufen.has(e.stufe) && pakete.get(e.schluessel)?.einheit.schluessel !== e.schluessel)
      .map(async (e) => {
        const p = await paketKopfImVorrat(kurs, e);
        if (p) pakete.set(e.schluessel, p);
      }),
  );
}

/**
 * Kursverzeichnis für den Lernpfad: fehlend oder fremd → `null` (Platzhalter „wird vorbereitet“). Ein leeres Verzeichnis
 * (z. B. Vorschau des Wissenskurses ausgeschaltet oder alles zurückgezogen, L3-E22) räumt zuerst auf – offline gespeicherte
 * Pakete des Kurses verlassen Vorrat und Speicher wie bei jedem anderen Verzeichnis (ADR 0039 Nr. 12) – und ergibt dann
 * ebenfalls `null`. Ein Fehler beim Aufräumen hält den Platzhalter nicht auf.
 */
export async function verzeichnisFuerLernpfad(
  kurs: KursSlug,
  v: Verzeichnis | null,
  aufraeumen: (v: Verzeichnis) => Promise<unknown>,
): Promise<Verzeichnis | null> {
  if (!v || v.kurs !== kurs) return null;
  if (v.einheiten.length) return v;
  await aufraeumen(v).catch(() => undefined);
  return null;
}

/**
 * Seiten des Kurses samt Programmteilen in den Kursvorrat dieses Baus holen (nur was fehlt, Stufe C N9a, G-1); fehlten sie,
 * währenddessen „wird aktualisiert“ (ein vollständiger Stand flackert nicht). `true`, wenn alles da ist – ohne Service Worker
 * (Entwicklung) wie bisher.
 */
export async function holeSeiten(
  ui: Oberflaeche,
  kurs: KursSlug,
  setSeiten: (s: SeitenZustand | ((alt: SeitenZustand) => SeitenZustand)) => void,
): Promise<boolean> {
  setSeiten((alt) => (alt === 'unvollstaendig' ? 'aktualisiert' : alt));
  const stand = await bereiteOfflineVor(ui, kurs);
  const ok = stand === 'vollstaendig' || stand === 'ohne';
  setSeiten(ok ? 'vollstaendig' : 'unvollstaendig');
  return ok;
}

/**
 * Lernpfad eines Kurses (PLAN §3.1, B-24, ADR 0039 Nr. 12): Abschnitte (Stufen) → Einheiten als Stationen an der Linie →
 * Lektionen. Daten aus dem Kursverzeichnis (Netz zuerst, ohne Netz der Vorrat) und den Paketen auf dem Gerät; geschaffte
 * Lektionen aus der lokalen Datenbank. Die aktuelle und die nächste Einheit werden automatisch gespeichert; jede Einheit und
 * jede Stufe lässt sich bewusst offline speichern (Ring nach Bytes, B-27). Liegt etwas offline gespeichert, prüft der Lernpfad,
 * ob die Seiten des Kurses im Vorrat dieses Baus vollständig sind, und lässt sie sonst neu holen (Stufe C N9a, G-1). Links sind
 * einfache `<a>` (eigenes Dokument je Übung).
 * Eine Stufe, deren Prüfsteine in diesem Kurs alle geschafft sind, trägt „Stufe abgeschlossen“ (ADR 0043 Nr. 5, kein
 * Zertifikat); Geschichten und Prüfsteine sind in der Liste der Lektionen als solche benannt (L4-03). Offen steht nur die Stufe
 * der aktuellen Einheit; die übrigen klappen auf (`<details>`) und rendern ihre Stationen erst dann, und jede Karte zeichnet
 * sich erst in Sichtweite (Stufe C N8, KERN 4.0 §9: TBT, INP).
 */
export function LernpfadInsel({
  ui,
  kurs,
  adresse,
  texte,
  stufenTexte,
  geruest,
  wege,
  leer,
}: {
  ui: Oberflaeche;
  kurs: KursSlug;
  /** Adresse des Lernpfads (`/lern-app/<ui>/<kurs>`) */
  adresse: string;
  texte: LernpfadTexte;
  stufenTexte: StufenTexte;
  /** Kurs vom Server (`ladeGeruest`): steht schon ohne Browser-Programm da */
  geruest?: LernpfadGeruest | null;
  /** Wege zu Einstufung und Wiederholung, neben dem Startbalken */
  wege?: ReactNode;
  /** ohne Verzeichnis: der Satz für „ohne Verbindung“ und der eine Weg weiter */
  leer: { ohneNetz: string; weg: { adresse: string; text: string } };
}) {
  const [z, setZ] = useState<Zustand>(() => anfang(geruest));
  const [ziffern, setZiffern] = useState<Ziffern>('oestlich');
  const [fehlt, setFehlt] = useState<ReadonlySet<string>>(new Set());
  // von Hand aufgeklappte Stufen (die Stufe der aktuellen Einheit ist immer offen)
  const [offen, setOffen] = useState<ReadonlySet<Stufe>>(new Set());
  const offenJetzt = useRef<ReadonlySet<Stufe>>(offen);
  const pakete = useRef(new Map<string, PaketKopf>());
  // Stand der Kursseiten im Kursvorrat dieses Baus (gemeinsam für alle gespeicherten Einheiten des Kurses)
  const [seiten, setSeiten] = useState<SeitenZustand>('vollstaendig');

  useEffect(() => {
    let aktiv = true;
    async function laden() {
      const v = await verzeichnisFuerLernpfad(kurs, await ladeVerzeichnis(kurs), async (x) => raeumeAuf(await speicher(), x));
      if (!v) {
        if (aktiv) setZ({ art: 'leer', netz: navigator.onLine });
        return;
      }
      const sp = await speicher();
      // Alte Fassungen verlassen Vorrat und Speicher; offline gespeicherte Einheiten kommen in der neuen Fassung wieder
      const neuLaden = await raeumeAuf(sp, v).catch((): VerzeichnisEinheit[] => []);
      if (neuLaden.length)
        void speichereOffline(sp, kurs, neuLaden, { nachladen: true })
          .then(() => aktiv && window.dispatchEvent(new Event(STAND_GEAENDERT)))
          .catch(() => undefined);
      const { profil } = await vorhandenesProfil();
      const geschafft = profil ? await sp.alle('lektionen', profilBereich(profil.id)) : [];
      const erledigt = new Set(geschafft.map((l) => l.lektion));
      // dieselbe Stelle wie „Weiter lernen“ auf dem Start
      const gemerkt = profil ? await liesWeiter(sp, profil.id) : null;
      const weiter = gemerkt?.kurs === kurs ? gemerkt.lektion : null;
      if (erledigt.size) merkeLernstand(true);
      const fertig = new Set<string>(abgeschlosseneStufen(geschafft).get(kurs) ?? []);
      // Pakete auf dem Gerät (ohne Netz) für die Stufen mit Stationen, dann die aktuelle und die nächste Einheit
      // automatisch (ADR 0039 Nr. 12). Verschiebt ein gelesener Kopf die aktuelle Stufe (selten), kommt auch deren Stufe dazu.
      const sichtbar = () => new Set([aufgeklappteStufe(abschnitte(v, erledigt, pakete.current, weiter)), ...offenJetzt.current]);
      await koepfeAusDemVorrat(kurs, v, sichtbar(), pakete.current);
      for (const e of aktuelleUndNaechste(v, erledigt, weiter))
        if (!pakete.current.has(e.schluessel)) {
          const p = await ladePaketKopf(sp, kurs, e);
          if (p) pakete.current.set(e.schluessel, p);
        }
      await koepfeAusDemVorrat(kurs, v, sichtbar(), pakete.current);
      const offline = new Map((await sp.alle('pakete', [[kurs], [kurs, []]])).map((e) => [e.einheit, e]));
      // Seiten des Kurses im Kursvorrat dieses Baus (Stufe C N9a, G-1): nach einem Bauwechsel fehlen sie, bis der Worker sie neu
      // geholt hat – nur fragen, wenn hier etwas offline gespeichert ist (ohne Netz, kurz)
      const gespeichert = v.einheiten.some((e) => istOfflineGespeichert(e, offline));
      const fehlen = gespeichert && (await seitenStand(ui, kurs)) === 'fehlt';
      // als Übergang: React zeichnet die Stationen in Zeitscheiben statt in einem langen Block (Stufe C N8, TBT)
      if (!aktiv) return;
      startTransition(() => {
        setSeiten(fehlen ? 'aktualisiert' : 'vollstaendig');
        setZ({ art: 'bereit', v, abschnitte: abschnitte(v, erledigt, pakete.current, weiter), offline, fertig, erledigt, weiter });
      });
      if (fehlen) void holeSeiten(ui, kurs, setSeiten);
    }
    const neu = () =>
      void laden().catch(
        () =>
          aktiv &&
          setZ((alt) => (alt.art === 'laedt' || (alt.art === 'bereit' && alt.geruest) ? { art: 'leer', netz: navigator.onLine } : alt)),
      );
    neu();
    void einstellungsSpeicher(ui)
      .laden()
      .then((e) => aktiv && setZiffern(e.ziffern));
    void beimOeffnen().catch(() => undefined);
    window.addEventListener(STAND_GEAENDERT, neu);
    return () => {
      aktiv = false;
      window.removeEventListener(STAND_GEAENDERT, neu);
    };
  }, [kurs, ui]);

  if (z.art !== 'bereit')
    return (
      <div className="teppich-buehne min-h-[28rem] bg-gruen-950 text-weiss">
        {z.art === 'laedt' ? (
          <p className="sr-only">{texte.laedt}</p>
        ) : (
          <div className={`${BREIT} leerfeld-satz pt-2 pb-4`}>
            <p className="max-w-[24em] font-display text-24 leading-snug font-bold text-balance md:text-36">
              {z.netz ? texte.leer : leer.ohneNetz}
            </p>
            <a href={leer.weg.adresse} className={LEERWEG}>
              {leer.weg.text}
            </a>
          </div>
        )}
        {/* Einstufung und Wiederholung brauchen den Kurs: Ohne ihn steht nur der Weg, der weiterführt */}
        {z.art === 'laedt' ? <Startbalken anfang={null} wege={wege} /> : null}
        <div className="teppich-lauf" style={{ '--b': 249 } as CSSProperties}>
          <Webrahmen felder={14} />
        </div>
      </div>
    );

  const v = z.v;
  const liste = z.abschnitte;
  // Stationen neu berechnen, ohne Verzeichnis und Speicher neu zu laden (nur der Lernpfad liest die Paketköpfe)
  const aktualisiere = (offline?: Map<string, PaketEintrag>) =>
    startTransition(() =>
      setZ((alt) =>
        alt.art === 'bereit'
          ? { ...alt, abschnitte: abschnitte(alt.v, alt.erledigt, pakete.current, alt.weiter), ...(offline ? { offline } : {}) }
          : alt,
      ),
    );

  async function zeigeLektionen(s: Station) {
    const sp = await speicher();
    const p = await ladePaketKopf(sp, kurs, s.einheit);
    if (p) {
      pakete.current.set(s.einheit.schluessel, p);
      aktualisiere();
    } else setFehlt((alt) => new Set([...alt, s.einheit.schluessel]));
  }

  // Stufe von Hand aufgeklappt: erst dann ihre Stationen und die Paketköpfe ihrer Einheiten aus dem Vorrat. Als Übergang
  // (Stufe C N9a, INP „Stufe aufklappen“): Das geöffnete `<details>` zeichnet sich zuerst, die Stationen folgen in Zeitscheiben
  async function zeigeStufe(stufe: Stufe) {
    if (offenJetzt.current.has(stufe)) return;
    const neu = new Set([...offenJetzt.current, stufe]);
    offenJetzt.current = neu;
    startTransition(() => setOffen(neu));
    await koepfeAusDemVorrat(kurs, v, new Set([stufe]), pakete.current);
    aktualisiere();
  }

  // Einheit offline gespeichert: nur ihr Kopf und der Speicher `pakete` neu, nicht der ganze Lernpfad (Stufe C N8, INP)
  async function gespeichert(e: VerzeichnisEinheit) {
    const p = await paketKopfImVorrat(kurs, e);
    if (p) pakete.current.set(e.schluessel, p);
    const sp = await speicher();
    aktualisiere(new Map((await sp.alle('pakete', [[kurs], [kurs, []]])).map((x) => [x.einheit, x])));
  }

  // Stufe offline gespeichert: Köpfe ihrer Einheiten nur, wenn die Stufe Stationen zeigt; dazu der Speicher `pakete`
  async function stufeGespeichert(stufe: Stufe) {
    const zeigt = new Set([aufgeklappteStufe(liste), ...offenJetzt.current]);
    if (zeigt.has(stufe)) await koepfeAusDemVorrat(kurs, v, new Set([stufe]), pakete.current);
    const sp = await speicher();
    aktualisiere(new Map((await sp.alle('pakete', [[kurs], [kurs, []]])).map((x) => [x.einheit, x])));
  }

  // nach einem Abbruch: fehlen die Seiten im Kursvorrat dieses Baus, sagt es die Station („Erneut speichern“)
  async function seitenPruefen() {
    if ((await seitenStand(ui, kurs)) === 'fehlt') setSeiten('unvollstaendig');
  }

  const kontext: StationsKontext = {
    ui,
    ziffern,
    kurs,
    adresse,
    texte,
    stufenTexte,
    // Titel der Lektionen in der Sprache der Inhalte (Sprachkurse: Ausgangssprache; Wissenskurs: Deutsch)
    titelSprache: z.v.ausgangssprache ?? z.v.zielsprache,
    ausgang: z.v.ausgangssprache,
    offline: z.offline,
    fehlt,
    zeigeLektionen: (s) => void zeigeLektionen(s),
    gespeichert: (e) => gespeichert(e).catch(() => undefined),
    seiten,
    seitenVorhalten: () => holeSeiten(ui, kurs, setSeiten).catch(() => false),
    seitenPruefen: () => seitenPruefen().catch(() => undefined),
    stufeGespeichert: (stufe) => stufeGespeichert(stufe).catch(() => undefined),
    geruest: z.geruest,
  };

  return (
    <LernpfadStufen
      abschnitte={z.abschnitte}
      fertig={z.fertig}
      offen={offen}
      onAufklappen={(stufe) => void zeigeStufe(stufe).catch(() => undefined)}
      k={kontext}
      wege={wege}
    />
  );
}

function anfang(g: LernpfadGeruest | null | undefined): Zustand {
  if (!g) return { art: 'laedt' };
  const nichts: ReadonlySet<string> = new Set();
  const liste = abschnitte(g.v, nichts, new Map(g.kopf ? [[g.einheit, g.kopf]] : []));
  return { art: 'bereit', v: g.v, abschnitte: liste, offline: new Map(), fertig: nichts, erledigt: nichts, weiter: null, geruest: true };
}

/**
 * Was der Startbalken anbietet: die Lektion, die in der laufenden Einheit dran ist (`dran`). Lektionen des Wissenskurses nennt er
 * nur mit ihrer Nummer unter dem Thema der Einheit; ihr Titel steht im Lernpfad bei seinem Prüfvermerk. `null`: der ganze Kurs ist geschafft.
 */
function anfangVon(liste: readonly Abschnitt[], k: StationsKontext): Anfang | null {
  const s = liste.flatMap((a) => a.stationen).find((x) => x.aktuell);
  if (!s) return null;
  const f = (vorlage: string, n: number) => formatiere(vorlage, { n }, k.ui, k.ziffern);
  const nr = s.lektionen?.findIndex((l) => l.schluessel === s.dran) ?? -1;
  const lektion = s.lektionen?.[nr];
  const einheit = f(k.texte.einheit, s.nummer);
  const thema = themaVon(s.einheit, k.ui, k.ausgang);
  const titel = lektion && !lektion.vermerk ? lektion.titel : undefined;
  const lektionNr = lektion ? { text: f(k.texte.lektion, nr + 1) } : null;
  return {
    lektion: lektion ? `${k.adresse}/ueben?l=${encodeURIComponent(lektion.schluessel)}` : null,
    nummer: s.nummer,
    zeile: `${s.nummer === 1 && s.erledigt === 0 && nr <= 0 ? k.texte.ersteLektion : k.texte.aktuell} · ${einheit}`,
    titel: titel ? { text: titel, sprache: k.titelSprache } : (thema ?? lektionNr ?? { text: einheit }),
    einheit: titel ? thema : thema ? lektionNr : null,
  };
}

/**
 * Die Stufen des Lernpfads (Stufe C N8): Überschrift und „Stufe abgeschlossen“ je Stufe; Stationen nur für die Stufe der
 * aktuellen Einheit (`aufgeklappteStufe`) und für von Hand aufgeklappte Stufen (`offen`), die übrigen als `<details>` mit der
 * Zahl ihrer Einheiten. Die Stufe, in der es weitergeht, steht zuerst: Startbalken und Teppich sind die Bühne der Seite.
 */
export function LernpfadStufen({
  abschnitte: liste,
  fertig,
  offen,
  onAufklappen,
  k,
  wege,
}: {
  abschnitte: readonly Abschnitt[];
  /** in diesem Kurs abgeschlossene Stufen */
  fertig: ReadonlySet<string>;
  offen: ReadonlySet<Stufe>;
  onAufklappen: (stufe: Stufe) => void;
  k: StationsKontext;
  wege?: ReactNode;
}) {
  const { texte, stufenTexte, ui, ziffern } = k;
  const aktuelleStufe = aufgeklappteStufe(liste);
  const reihe = [...liste.filter((a) => a.stufe === aktuelleStufe), ...liste.filter((a) => a.stufe !== aktuelleStufe)];
  return (
    <div className={`flex flex-col ${k.geruest ? 'lernpfad-geruest' : ''}`} aria-busy={k.geruest}>
      {reihe.map((a) => {
        const offenHier = a.stufe === aktuelleStufe;
        const marke = fertig.has(a.stufe) ? (
          <p
            data-stufe-abgeschlossen={a.stufe}
            className="inline-flex items-center gap-2 rounded-pill bg-gold px-4 py-1 text-16 font-bold text-tinte"
          >
            <LernStern className="size-5 shrink-0" />
            {stufenTexte.abgeschlossen}
          </p>
        ) : null;
        return (
          // Die Bühne bleibt dieselbe, wenn der Lernstand in eine andere Stufe führt als das Gerüst: nichts verschiebt sich
          <section key={offenHier ? 'buehne' : a.stufe} aria-labelledby={`stufe-${a.stufe}`} className="flex flex-col">
            <div className={`bg-gruen-950 text-weiss ${offenHier ? 'teppich-buehne' : 'py-8 md:py-10'}`}>
              {offenHier ? (
                <>
                  <Startbalken anfang={anfangVon(liste, k)} wege={wege} />
                  <KursTeppich
                    felder={a.stationen.map((s) => ({
                      station: s,
                      kennung: formatiere(texte.einheit, { n: s.nummer }, ui, ziffern),
                      thema: themaVon(s.einheit, ui, k.ausgang),
                      stand: formatiere(texte.fortschritt, { erledigt: s.erledigt, gesamt: s.einheit.lektionen }, ui, ziffern),
                    }))}
                    name={texte.stufe[a.stufe]}
                    ueberschriftId={`stufe-${a.stufe}`}
                    marke={marke}
                    stand={formatiere(
                      texte.fortschritt,
                      {
                        erledigt: a.stationen.reduce((n, s) => n + s.erledigt, 0),
                        gesamt: a.stationen.reduce((n, s) => n + s.einheit.lektionen, 0),
                      },
                      ui,
                      ziffern,
                    )}
                    ui={ui}
                    ziffern={ziffern}
                    geruest={k.geruest}
                  />
                </>
              ) : (
                // Eine andere Stufe: ihr Teppich als schmale Bahn, bis sie an der Reihe ist
                <div className={`${BREIT} grid items-center gap-x-10 gap-y-4 md:grid-cols-[minmax(12rem,auto)_minmax(0,1fr)]`}>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <h3 id={`stufe-${a.stufe}`} className="text-display-1 leading-none font-bold">
                      {texte.stufe[a.stufe]}
                    </h3>
                    {marke}
                  </div>
                  <div aria-hidden className="teppich-bahn">
                    {k.geruest ? (
                      <Webrahmen felder={a.stationen.length} ab={a.stationen[0]!.nummer} rand={false} />
                    ) : (
                      <Teppich baender={a.stationen.map(bandVon)} fein={4} />
                    )}
                  </div>
                </div>
              )}
            </div>
            {offenHier ? (
              <Stationen abschnitt={a} k={k} klasse={`${BREIT} pt-abschnitt-klein`} />
            ) : (
              <details
                data-stufe-zu={a.stufe}
                className={`${BREIT} group`}
                // schon geöffnet, bevor das Programm da war
                ref={(d) => {
                  if (d?.open) onAufklappen(a.stufe);
                }}
                onToggle={(e) => {
                  if (e.currentTarget.open) onAufklappen(a.stufe);
                }}
              >
                <summary className="flex min-h-16 cursor-pointer items-center gap-3 border-b-2 border-tinte py-3 text-20 font-bold">
                  <ChevronDown aria-hidden className="size-6 shrink-0 group-open:rotate-180 motion-safe:transition-transform" />
                  {formatiere(texte.stufeZeigen, { stufe: texte.stufe[a.stufe], anzahl: a.stationen.length }, ui, ziffern)}
                </summary>
                {offen.has(a.stufe) ? <Stationen abschnitt={a} k={k} klasse="pt-abschnitt-klein" /> : null}
              </details>
            )}
            {/* „Stufe offline speichern“ am Ende der Stufe, nicht unter ihrer Überschrift: Der Block zeichnet sich erst nach dem
                Verzeichnis und war im ersten Bildschirm das größte Element (LCP live 5,7 s, Stufe C Schluss) */}
            <div className={`${BREIT} pt-5 pb-abschnitt-klein`}>
              {k.geruest ? (
                <div className="min-h-34 md:min-h-22" />
              ) : (
                <OfflineStufe
                  ui={ui}
                  ziffern={ziffern}
                  kurs={k.kurs}
                  stufe={texte.stufe[a.stufe]}
                  einheiten={a.stationen.map((s) => s.einheit)}
                  offline={k.offline}
                  seiten={k.seiten}
                  seitenVorhalten={k.seitenVorhalten}
                  seitenPruefen={k.seitenPruefen}
                  onGespeichert={() => k.stufeGespeichert(a.stufe)}
                  texte={texte}
                />
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Satzspiegel innerhalb der vollen Breite (wie der Kopf der Seite) */
const BREIT = 'mx-auto w-full max-w-(--container-inhalt) px-4 md:px-8';

const bandVon = (s: Station) => ({ nr: s.nummer, gesamt: s.einheit.lektionen, fertig: s.erledigt });

/** Was jede Station braucht (gleich für alle Stationen eines Lernpfads). */
export type StationsKontext = {
  ui: Oberflaeche;
  ziffern: Ziffern;
  kurs: KursSlug;
  adresse: string;
  texte: LernpfadTexte;
  stufenTexte: StufenTexte;
  titelSprache: Sprache;
  /** Ausgangssprache der Richtung (Thema der Einheit, falls es in der Oberflächensprache fehlt); Wissenskurs `null` */
  ausgang: Sprache | null;
  /** bewusst offline gespeicherte Einheiten (Speicher `pakete`) */
  offline: ReadonlyMap<string, PaketEintrag>;
  /** Einheiten, deren Lektionen ohne Verbindung nicht zu laden waren */
  fehlt: ReadonlySet<string>;
  zeigeLektionen: (s: Station) => void;
  /** nach „Einheit offline speichern“: Station und Speicher `pakete` neu lesen */
  gespeichert: (e: VerzeichnisEinheit) => Promise<void>;
  /** Stand der Kursseiten im Kursvorrat dieses Baus (Stufe C N9a, G-1) */
  seiten: SeitenZustand;
  /** Seiten des Kurses holen (nach dem Speichern, „Erneut speichern“); `true`, wenn alles da ist */
  seitenVorhalten: () => Promise<boolean>;
  /** Stand der Kursseiten ohne Netz neu lesen (nach einem Abbruch) */
  seitenPruefen: () => Promise<void>;
  /** nach „Stufe offline speichern“: Speicher `pakete` und, falls sichtbar, die Stationen der Stufe neu lesen */
  stufeGespeichert: (stufe: Stufe) => Promise<void>;
  /** Gerüst vom Server: noch ohne Paketgrößen, deshalb ohne „offline speichern“ und „Lektionen zeigen“ (ihr Platz bleibt frei) */
  geruest?: true;
};

/** Stationen je Takt beim Aufbau einer Stufe (`Stationen`). */
export const STATIONEN_JE_TAKT = 4;

/** Wie viele Stationen nach einem weiteren Takt stehen (von `gezeigt` aus, höchstens alle `n`). */
export const naechsterTakt = (gezeigt: number, n: number): number => Math.min(n, gezeigt + STATIONEN_JE_TAKT);
/** Ruhe nach dem Aufbau der ersten Stationen, nach der die übrigen ohne Eingabe folgen (ms). */
export const RUHE_MS = 1500;
/**
 * Eingaben, nach denen die übrigen Stationen folgen: Klick bzw. Tippen und Taste (losgelassen). Bildlauf und Rad nicht (Stufe C
 * N9a, Spur der Messbau-Stufe): Wer zu einem Knopf blättert, tippt ihn Augenblicke später an – die Häppchen liefen dann genau
 * in dieses Tippen hinein (Übernahme und Stil eines Häppchens ≈ 120 ms bei CPU ×6). Blättern holt die Stationen nach der
 * Ruhezeit; der Browser hält die Ansicht dabei an ihrem Platz (Scroll Anchoring).
 */
const EINGABEN = ['click', 'keyup'] as const;

let weitereStationen: Promise<void> | null = null;

/**
 * Wann die übrigen Stationen folgen dürfen (Stufe C N9a, Gegenprüfung N8 Nr. 5a): erst nach der ersten Eingabe auf der Seite
 * (`EINGABEN`) oder nach `RUHE_MS` – und dann erst nach dem nächsten Bild. So trifft die erste Eingabe (etwa „offline
 * speichern“ direkt nach dem Öffnen) nie auf Rendern, Übernahme und Layout weiterer Häppchen (INP). Einmal je Seite; danach
 * (z. B. beim Aufklappen einer Stufe) folgen die Takte sofort.
 */
export function nachEingabeOderRuhe(): Promise<void> {
  if (!weitereStationen)
    weitereStationen = new Promise<void>((weiter) => {
      const los = () => {
        clearTimeout(zeit);
        for (const art of EINGABEN) window.removeEventListener(art, los, true);
        requestAnimationFrame(() => setTimeout(weiter, 0));
      };
      const zeit = setTimeout(los, RUHE_MS);
      for (const art of EINGABEN) window.addEventListener(art, los, { capture: true, passive: true });
    });
  return weitereStationen;
}

/**
 * Stationen einer Stufe an der Linie (B-24): Die Linie zeichnet sich je Stufe von Station zu Station (`--i` Station in der
 * Stufe, `--n` Abschnitte der Stufe), auch beim späteren Aufklappen ohne Wartezeit.
 */
function Stationen({ abschnitt, k, klasse }: { abschnitt: Abschnitt; k: StationsKontext; klasse: string }) {
  const n = abschnitt.stationen.length;
  // In Häppchen (Stufe C N8): zuerst die ersten Stationen, dann je Takt weitere – Rendern, Stil und Layout einer ganzen Stufe
  // (bis 16 Einheiten) liefen sonst in einem langen Block auf dem Hauptfaden (TBT, INP); die Takte erst nach der ersten Eingabe
  // oder nach einer Ruhezeit (N9a, `nachEingabeOderRuhe`)
  const [gezeigt, setGezeigt] = useState(() => naechsterTakt(0, n));
  useEffect(() => {
    if (gezeigt >= n) return;
    let aktiv = true;
    let takt: ReturnType<typeof setTimeout> | undefined;
    void nachEingabeOderRuhe().then(() => {
      if (aktiv) takt = setTimeout(() => startTransition(() => setGezeigt((g) => naechsterTakt(g, n))), 0);
    });
    return () => {
      aktiv = false;
      clearTimeout(takt);
    };
  }, [gezeigt, n]);
  return (
    <ol className={`flex flex-col ${klasse}`} style={{ '--n': Math.max(1, n - 1) } as CSSProperties}>
      {abschnitt.stationen.slice(0, gezeigt).map((s, i) => (
        <StationEintrag key={s.einheit.schluessel} s={s} i={i} letzte={i === n - 1} k={k} />
      ))}
    </ol>
  );
}

/**
 * Läufer neben den Stationen (ADR 0055): Der Weg selbst ist geknüpft. Jede Einheit setzt ihn mit ihrem Motiv fort; so weit
 * wie ihre Lektionen geschafft sind, ist er fertig, darunter liegen die Kettfäden mit der Vorlage.
 */
function Laeufer({ s, letzte, children }: { s: Station; letzte: boolean; children: ReactNode }) {
  const band = bandVon(s);
  const reihen = geknuepft(band);
  return (
    <div aria-hidden className={`laeufer ${letzte ? 'laeufer-ende' : ''}`} style={{ '--anteil': reihen / BAND } as CSSProperties}>
      {reihen < BAND ? <Laeuferbild nr={band.nr} vorlage /> : null}
      {reihen > 0 ? <Laeuferbild nr={band.nr} className="laeufer-fertig" /> : null}
      <span
        className={`lernweg-station relative mt-3 flex size-12 items-center justify-center bg-papier font-display text-18 font-bold text-tinte sternform md:mt-4 md:size-16 md:text-24`}
      >
        {children}
      </span>
    </div>
  );
}

/** Das Feld einer Station, deren Lektionen noch nicht auf dem Gerät liegen: so viele kleine Fliesen, wie sie Lektionen hat */
function Feldstreifen({ gesamt, fertig }: { gesamt: number; fertig: number }) {
  return (
    <span aria-hidden className="feldstreifen">
      {Array.from({ length: gesamt }, (_, i) => (
        <span key={i} className={`fliese ${i < fertig ? 'fliese-gesetzt' : ''}`} />
      ))}
    </span>
  );
}

/** Zusatz im Vermerk: bricht nur als Ganzes um, sein Punkt bleibt am Ende der Zeile davor. */
function Zusatz({ children }: { children: ReactNode }) {
  return (
    <>
      {' · '}
      <span className="inline-block">{children}</span>
    </>
  );
}

/**
 * Eine Station: Nummer auf dem Läufer, daneben Thema, Fortschritt, die Lektionen als Fliesenfeld in der Glasur der Einheit
 * (falls das Paket auf dem Gerät liegt, sonst ein Streifen des Felds und „Lektionen zeigen“), Grammatik-Tipps und „Einheit
 * offline speichern“. Jede geschaffte Lektion ist eine glasierte Fliese; wo vier zusammenstoßen, schließt sich ein Stern, und
 * mit der letzten bekommt das Feld seinen Rahmen (`.feld`). Die Station zeichnet sich samt ihrem Stück Läufer erst in
 * Sichtweite (`zeichnen-bei-sicht`); die laufende steht immer, ihre Karte ragt am Telefon bis zum Rand.
 */
function StationEintrag({ s, i, letzte, k }: { s: Station; i: number; letzte: boolean; k: StationsKontext }) {
  const { ui, ziffern, texte, stufenTexte, titelSprache, adresse } = k;
  const f = (vorlage: string, werte: Record<string, number>) => formatiere(vorlage, werte, ui, ziffern);
  const thema = themaVon(s.einheit, ui, k.ausgang);
  const kennung = f(texte.einheit, { n: s.nummer });
  // Prüfvermerk: Tag der Freigabe (UTC, wie im Paket) in der Oberflächensprache
  const datum = (iso: string) =>
    new Intl.DateTimeFormat(intlSprache(ui, ziffern), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${iso}T00:00:00Z`),
    );
  // die Fliese, die als nächste gesetzt wird
  const dran = s.dran;
  const n = s.einheit.lektionen;
  // Wissenskurs: Vermerk und Aussagen stehen neben ihrer Fliese, je Lektion eine Zeile
  const mitVermerk = s.lektionen?.some((l) => l.vermerk) ?? false;
  return (
    <li
      className={`flex gap-4 md:gap-10 ${s.aktuell ? '' : 'station-knapp zeichnen-bei-sicht'}`}
      style={{ '--i': i, '--lektionen': s.lektionen?.length ?? 0 } as CSSProperties}
    >
      <Laeufer s={s} letzte={letzte}>
        {zahl(s.nummer, ui, ziffern)}
      </Laeufer>
      <div className={`min-w-0 flex-1 ${letzte ? '' : s.aktuell ? 'pb-10 md:pb-14' : 'pb-8 md:pb-12'}`}>
        <section
          aria-labelledby={`einheit-${s.nummer}`}
          className={`flex flex-col gap-4 glasur-feld-${(s.nummer - 1) % 5} ${s.aktuell ? 'border-tinte bg-weiss zeichnen-bei-sicht max-md:-mx-4 max-md:border-t-2 max-md:px-4 max-md:pt-4 max-md:pb-6 md:gap-6 md:border-2 md:p-8 lg:p-10' : 'border-t-2 border-tinte pt-4'}`}
        >
          <div className="flex min-w-0 flex-col gap-3">
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-18">
              <span className="font-bold">{kennung}</span>
              <span className="text-tinte-2">{f(texte.fortschritt, { erledigt: s.erledigt, gesamt: n })}</span>
              {s.einheit.hinweis ? <span className="text-16 text-tinte-2">{texte.ungeprueft}</span> : null}
              {s.einheit.vorschau ? (
                // Vorschau des Wissenskurses (L3-E22): Einheit mit ungeprüften Entwürfen als Text-Marke, nicht nur farbig
                <span
                  data-einheit-entwurf={s.einheit.schluessel}
                  className="rounded-pill border border-warnung bg-warnung-toenung px-3 py-0.5 text-16 font-bold text-tinte"
                >
                  {texte.einheitEntwurf}
                </span>
              ) : null}
            </p>
            <h4
              id={`einheit-${s.nummer}`}
              className={`leading-ueberschrift font-bold text-balance ${s.aktuell ? 'text-30 md:text-48' : 'text-24 md:text-36'}`}
            >
              {thema ? (
                <span lang={thema.sprache} dir={richtung(thema.sprache)}>
                  {thema.text}
                </span>
              ) : (
                kennung
              )}
            </h4>
            {thema?.zusatz ? (
              <p lang={thema.sprache} dir={richtung(thema.sprache)} className="text-18 text-tinte-2">
                {thema.zusatz}
              </p>
            ) : null}
          </div>
          {s.lektionen ? (
            <div className="feld-rahmen">
              <ul
                className={`feld ${mitVermerk ? 'feld-zeilen' : ''} ${s.erledigt >= n ? 'feld-fertig' : ''}`}
                style={{ '--spalten': feldSpalten(n) } as CSSProperties}
              >
                {s.lektionen.map((l, nr) => (
                  <li key={l.schluessel}>
                    <a
                      href={`${adresse}/ueben?l=${encodeURIComponent(l.schluessel)}`}
                      // den Pfeil auf der Fliese sieht ein Vorleseprogramm nicht
                      aria-current={l.schluessel === dran ? 'step' : undefined}
                      className={`fliese ${l.erledigt ? 'fliese-gesetzt' : l.schluessel === dran ? 'fliese-dran' : ''}`}
                    >
                      <span aria-hidden className="fliese-zeichen sternform">
                        {l.erledigt ? (
                          <Check className="size-5" strokeWidth={3} />
                        ) : l.schluessel === dran ? (
                          <ArrowRight className="size-6 rtl:rotate-180" strokeWidth={2.5} />
                        ) : (
                          zahl(nr + 1, ui, ziffern)
                        )}
                      </span>
                      <span className="fliese-text">
                        {l.titel ? (
                          <span lang={titelSprache} dir={richtung(titelSprache)}>
                            {l.titel}
                          </span>
                        ) : (
                          f(texte.lektion, { n: nr + 1 })
                        )}
                        <LektionsArtMarke art={l.art} texte={stufenTexte.art} />
                      </span>
                      {l.erledigt ? <span className="sr-only">({texte.geschafft})</span> : null}
                    </a>
                    {l.vermerk ? (
                      <div className="feld-vermerk">
                        {l.vermerk.entwurf ? (
                          // Vorschau (L3-E22): ungeprüfter Entwurf statt Prüfvermerk, mit derselben Kennzeichnung je Lektion.
                          // Was das heißt, steht einmal oben auf der Seite (`EntwurfHinweis`)
                          <p data-entwurf={l.schluessel} className="text-tinte-2">
                            <strong className="font-bold text-warnung">{texte.entwurfVermerk}</strong>
                            {l.vermerk.kinderGeeignet ? <Zusatz>{texte.fuerKinder}</Zusatz> : null}
                            {l.vermerk.strittig ? <Zusatz>{texte.strittig}</Zusatz> : null}
                          </p>
                        ) : l.vermerk.geprueftAm ? (
                          // Wissenskurs: Prüfvermerk ohne Namen und Kennzeichnung je Lektion (KERN 4.0 §2.3, PLAN §6.7 Nr. 7)
                          <p data-pruefvermerk={l.schluessel} className="text-tinte-2">
                            {formatiere(texte.pruefvermerk, { datum: datum(l.vermerk.geprueftAm) }, ui, ziffern)}
                            {l.vermerk.kinderGeeignet ? <Zusatz>{texte.fuerKinder}</Zusatz> : null}
                            {l.vermerk.strittig ? <Zusatz>{texte.strittig}</Zusatz> : null}
                          </p>
                        ) : null}
                        {l.vermerk.aussagen.length ? (
                          // Wissenskurs: alle Aussagen der Lektion mit Quellenzeile, auch die ohne Quizfrage (KERN 4.0 §2.3)
                          <details data-lektionsinhalt={l.schluessel}>
                            <summary className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-bold">
                              <ChevronDown aria-hidden className="size-5 shrink-0" />
                              {formatiere(texte.inhalt, { anzahl: l.vermerk.aussagen.length }, ui, ziffern)}
                            </summary>
                            <ul className="flex flex-col gap-3 pb-2">
                              {l.vermerk.aussagen.map((x) => (
                                <li key={x.schluessel} className="flex flex-col gap-1">
                                  <p lang="de" dir="ltr" className="text-18">
                                    {x.text}
                                  </p>
                                  <p className="text-tinte-2">
                                    {texte.quelle}:{' '}
                                    <bdi lang="de" dir="ltr">
                                      {x.quelle}
                                    </bdi>
                                  </p>
                                  {x.strittig ? <p className="font-bold">{texte.strittigesThema}</p> : null}
                                </li>
                              ))}
                            </ul>
                          </details>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Feldstreifen gesamt={n} fertig={s.erledigt} />
          )}
          {k.geruest ? (
            <div className={s.lektionen ? 'min-h-36 md:min-h-22' : 'min-h-27 sm:min-h-12'} />
          ) : (
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
              {s.lektionen ? null : (
                <button
                  type="button"
                  onClick={() => k.zeigeLektionen(s)}
                  className="inline-flex min-h-12 items-center gap-2 text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 hover:text-gruen-950 hover:decoration-current"
                >
                  <ChevronDown aria-hidden className="size-5" />
                  {texte.lektionenZeigen}
                </button>
              )}
              {k.fehlt.has(s.einheit.schluessel) ? (
                <p role="status" className="text-16 text-tinte-2">
                  {texte.nichtGeladen}
                </p>
              ) : null}
              {s.tipps ? (
                <a
                  href={`${adresse}/tipps?e=${encodeURIComponent(s.einheit.schluessel)}`}
                  className="inline-flex min-h-12 items-center gap-2 text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 hover:text-gruen-950 hover:decoration-current"
                >
                  <Lightbulb aria-hidden className="size-5 text-gruen-700" />
                  {texte.tipps}
                </a>
              ) : null}
              <OfflineEinheit
                ui={ui}
                ziffern={ziffern}
                kurs={k.kurs}
                einheit={s.einheit}
                gespeichert={istOfflineGespeichert(s.einheit, k.offline)}
                seiten={k.seiten}
                seitenVorhalten={k.seitenVorhalten}
                onGespeichert={() => k.gespeichert(s.einheit)}
                knapp={!s.aktuell}
                texte={texte}
              />
            </div>
          )}
        </section>
      </div>
    </li>
  );
}
