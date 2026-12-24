'use client';

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  type EinstufungsErgebnis,
  einheitenFuer,
  einstufungsEreignis,
  hoechstens,
  kandidatenAus,
  stufenAus,
} from '@/lib/lernapp/engine/einstufung';
import { formatiere, type Ziffern } from '@/lib/lernapp/format';
import { type KursSlug, type Oberflaeche, richtung, type Sprache, type Stufe } from '@/lib/lernapp/kurse';
import { ladePaketKopf, ladeVerzeichnis } from '@/lib/lernapp/lokal/vorrat';
import { beimOeffnen, nachHandlung } from '@/lib/lernapp/oberflaeche/abgleich';
import { einstellungsSpeicher } from '@/lib/lernapp/oberflaeche/einstellungen';
import { geraet, heute, meldeStand, merkeWeiter } from '@/lib/lernapp/oberflaeche/geraet';
import { themaVon } from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import type { Verzeichnis } from '@/lib/lernapp/paket/typen';
import type { EinstufungTexte, KandidatenQuelle } from '../Einstufung';
import { LadeTafel } from '../LadeTafel';
import { Leerfeld } from '../Leerfeld';
import { type SpielerTexte, STANDARD_OPTIONEN } from '../typen';
import { Stufentor } from '../Stufentor';
import { SpielerGrenze } from './UebenInsel';

/** Der Test als eigener Chunk (KERN 4.0 §9): erst nach „Test beginnen“. */
const ladeTest = () => import('../Einstufung');
const Einstufung = lazy(() => ladeTest().then((m) => ({ default: m.Einstufung })));
/** Volle Prüfung der Pakete (Zod) und der Ausgang der Ereignisse – erst, wenn der Test läuft bzw. endet. */
const ladePakete = () => import('@/lib/lernapp/lokal/pakete');
const ladeAusgang = () => import('@/lib/lernapp/lokal/ausgang');

type Zustand =
  | { art: 'laedt' }
  /** kein Test da: ohne Verbindung noch nicht auf dem Gerät, sonst in Vorbereitung */
  | { art: 'bald'; netz: boolean }
  | { art: 'bereit'; v: Verzeichnis; ziffern: Ziffern; hoeren: boolean }
  | { art: 'laeuft'; v: Verzeichnis; ziffern: Ziffern; hoeren: boolean };

/** Der eine Weg nach vorn, auf dunklem Grund */
const GOLD =
  'inline-flex min-h-14 druck items-center justify-center rounded-pill bg-gold px-12 py-2 text-center text-20 font-bold text-tinte no-underline outline-weiss hover:bg-weiss hover:text-tinte max-sm:w-full';
/** Der zweite Weg, gleich groß: eine Stufe leichter */
const LEICHTER =
  'inline-flex min-h-14 druck items-center justify-center rounded-pill border-2 border-gold px-10 py-2 text-center text-20 font-bold text-weiss no-underline outline-weiss hover:bg-gold hover:text-tinte max-sm:w-full';

type Einstieg = {
  lektion: string | null;
  einheitNr: number;
  thema: { text: string; sprache: Sprache } | null;
  /** erste Lektion eine Stufe tiefer */
  leichter: string | null;
};

/**
 * Einstufungstest (PLAN §3.1, ADR 0043 Nr. 6: drei Aufgaben je Stufe, adaptiv, lokal). Die statische Hülle zeigt den Hinweis
 * „ohne Zeitgrenze, ohne Wertung“; erst „Test beginnen“ lädt den Test, die Pakete der jeweils nötigen Stufe (Vorrat zuerst,
 * Zod-Prüfung) und die Übungs-Chunks. Am Ende entsteht das Ereignis `einstufung` (ADR 0038) – erst dann wird auf einem
 * neuen Gerät ein Profil angelegt –, „Weiter lernen“ zeigt auf die erste Lektion der vorgeschlagenen Einheit, und mit
 * gebundenem Konto wird abgeglichen. Das Ergebnis nennt je geprüfter Stufe die Zahlen und bietet gleich groß an, eine Stufe
 * leichter zu beginnen. Für Wissen und Koran (eigene Stufen, noch ohne Pakete) gilt „wird vorbereitet“.
 */
export function EinstufungInsel({
  ui,
  kurs,
  adresse,
  texte,
  spielerTexte,
  stufenNamen,
  einheitText,
  lernpfad,
  stufen = [],
}: {
  ui: Oberflaeche;
  kurs: KursSlug;
  /** Adresse des Lernpfads dieses Kurses */
  adresse: string;
  texte: EinstufungTexte;
  spielerTexte: SpielerTexte;
  stufenNamen: Record<Stufe, string>;
  /** „Einheit {n, number}“ */
  einheitText: string;
  lernpfad: { adresse: string; text: string };
  /** Stufen des Kurses vom Server: Der Vorhof mit seinen Toren steht schon vor dem Laden */
  stufen?: Stufe[];
}) {
  const [z, setZ] = useState<Zustand>({ art: 'laedt' });
  const [einstieg, setEinstieg] = useState<Einstieg | null>(null);
  const [gesichert, setGesichert] = useState(false);
  const hoeren = useRef(true);

  useEffect(() => {
    let aktiv = true;
    Promise.all([ladeVerzeichnis(kurs), einstellungsSpeicher(ui).laden()])
      .then(([v, e]) => {
        if (!aktiv) return;
        hoeren.current = e.hoeren;
        setZ(
          v && v.kurs === kurs && v.einheiten.length
            ? { art: 'bereit', v, ziffern: e.ziffern, hoeren: e.hoeren }
            : { art: 'bald', netz: navigator.onLine },
        );
      })
      .catch(() => aktiv && setZ({ art: 'bald', netz: navigator.onLine }));
    void beimOeffnen().catch(() => undefined);
    return () => {
      aktiv = false;
    };
  }, [kurs, ui]);

  const v = z.art === 'bereit' || z.art === 'laeuft' ? z.v : null;

  // Aufgaben einer Stufe: erste und letzte Einheit der Stufe, Pakete geprüft (Zod) aus dem Vorrat bzw. dem Netz
  const ladeKandidaten: KandidatenQuelle = useCallback(
    async (stufe) => {
      if (!v) return { kandidaten: [], lexikon: [] };
      const [{ ladePaket }, { sp }] = await Promise.all([ladePakete(), geraet(ui)]);
      const kandidaten = [];
      const lexikon: string[] = [];
      for (const e of einheitenFuer(v.einheiten, stufe)) {
        const p = await ladePaket(sp, kurs, e);
        if (!p) continue;
        kandidaten.push(...kandidatenAus(e, p.lektionen, { hoeren: hoeren.current }));
        lexikon.push(...p.lektionen.flatMap((l) => l.lexikon ?? []));
      }
      return { kandidaten, lexikon };
    },
    [v, kurs, ui],
  );

  // Ergebnis speichern: Ereignis `einstufung`, Ableitung, „Weiter lernen“ auf die vorgeschlagene Einheit, Abgleich
  const fertig = useCallback(
    async (e: EinstufungsErgebnis | null) => {
      if (!v || !e) {
        setGesichert(true);
        return;
      }
      const nr = v.einheiten.findIndex((x) => x.schluessel === e.einheit);
      const verweis = nr >= 0 ? v.einheiten[nr] : undefined;
      const darunter = v.einheiten.find((x) => x.schluessel === e.leichter?.einheit);
      const [{ sp, profil }, { haengeAn }] = await Promise.all([geraet(ui), ladeAusgang()]);
      const ereignis = einstufungsEreignis(kurs, e);
      if (ereignis) await haengeAn(sp, profil, ereignis);
      const [erste, leichter] = await Promise.all(
        [verweis, darunter].map(async (x) => (x ? (await ladePaketKopf(sp, kurs, x).catch(() => null))?.lektionen[0] : undefined)),
      );
      if (erste) await merkeWeiter(sp, profil.id, { kurs, lektion: erste.schluessel, ...(erste.titel ? { titel: erste.titel } : {}) });
      const { leiteNeuAb } = await import('@/lib/lernapp/lokal/ableitung');
      await leiteNeuAb(sp, profil.id, heute());
      setEinstieg({
        lektion: erste?.schluessel ?? null,
        einheitNr: nr + 1,
        thema: verweis ? themaVon(verweis, ui, v.ausgangssprache) : null,
        leichter: leichter?.schluessel ?? null,
      });
      meldeStand();
      setGesichert(true);
      void nachHandlung().catch(() => undefined);
    },
    [v, kurs, ui],
  );

  // gleiche Fläche wie der Anfang des Tests: nichts springt, nichts blitzt hell auf
  if (z.art === 'laedt' && !stufen.length)
    return (
      <div className="vorhof">
        <p className="text-18">{texte.laedt}</p>
      </div>
    );
  if (z.art === 'bald') return <Leerfeld lage="offen" text={z.netz ? texte.bald : texte.nichtVerfuegbar} weg={lernpfad} />;
  if (z.art === 'bereit' || z.art === 'laedt') {
    const vorhanden = z.art === 'laedt' ? stufen : stufenAus(z.v.einheiten);
    return (
      <div className="vorhof">
        <div className="flex flex-col items-start gap-8">
          <div className="flex flex-col gap-3">
            <p className="text-24 leading-ueberschrift font-bold text-balance md:text-36">{texte.hinweis}</p>
            {/* Am Rechner steht es sichtbar im Kopf der Seite, darunter dort nur für Vorlesehilfen */}
            {vorhanden.length ? (
              <p aria-hidden className="text-18 text-pretty text-gruen-100 lg:hidden">
                {formatiere(texte.text, { anzahl: hoechstens(vorhanden) }, ui, z.art === 'bereit' ? z.ziffern : undefined)}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            disabled={z.art === 'laedt'}
            onClick={() => {
              if (z.art === 'laedt') return;
              void ladeTest().catch(() => undefined);
              setZ({ ...z, art: 'laeuft' });
            }}
            className={GOLD}
          >
            {texte.start}
          </button>
        </div>
        <div className="mx-auto w-full max-w-md">
          <Stufentor stufen={vorhanden} namen={stufenNamen} />
        </div>
      </div>
    );
  }

  const f = (vorlage: string, werte: Record<string, string | number>) => formatiere(vorlage, werte, ui, z.ziffern);
  const ergebnisAnsicht = (e: EinstufungsErgebnis | null) => (
    <>
      {e ? (
        <>
          <p className="text-24 font-bold text-gold">{f(texte.ergebnisStufe, { stufe: stufenNamen[e.stufe] })}</p>
          {einstieg && einstieg.einheitNr > 0 ? (
            <p className="text-18">
              {f(einheitText, { n: einstieg.einheitNr })}
              {einstieg.thema ? (
                <>
                  {': '}
                  <bdi lang={einstieg.thema.sprache} dir={richtung(einstieg.thema.sprache)}>
                    {einstieg.thema.text}
                  </bdi>
                </>
              ) : null}
            </p>
          ) : null}
          <ul className="flex w-full max-w-md flex-col">
            {e.stufen.map((x) => (
              <li key={x.stufe} className="flex min-h-12 items-center gap-4 border-b border-gruen-700 text-20 first:border-t">
                <b className="min-w-10 font-display text-24">{stufenNamen[x.stufe]}</b>
                <span aria-hidden className="flex gap-1.5">
                  {Array.from({ length: x.gesamt }, (_, i) => (
                    <i key={i} className={`size-4 rotate-45 border-2 border-gold ${i < x.richtig ? 'bg-gold' : ''}`} />
                  ))}
                </span>
                <span className="ms-auto">{f(texte.jeStufe, { richtig: x.richtig, gesamt: x.gesamt })}</span>
              </li>
            ))}
          </ul>
          <p className="text-18 text-gruen-100">{texte.ergebnisText}</p>
        </>
      ) : (
        <p className="text-18 text-gruen-100">{texte.bald}</p>
      )}
      {gesichert ? (
        <div className="flex flex-wrap items-center gap-4">
          {einstieg?.lektion ? (
            <a href={`${adresse}/ueben?l=${encodeURIComponent(einstieg.lektion)}`} className={GOLD}>
              {texte.einsteigen}
            </a>
          ) : null}
          {e?.leichter && einstieg?.leichter ? (
            <a href={`${adresse}/ueben?l=${encodeURIComponent(einstieg.leichter)}`} className={LEICHTER}>
              {f(texte.leichter, { stufe: stufenNamen[e.leichter.stufe] })}
            </a>
          ) : null}
          <a
            href={lernpfad.adresse}
            className="inline-flex min-h-12 items-center text-18 font-bold text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-gold sm:px-4"
          >
            {lernpfad.text}
          </a>
          {e ? <p className="w-full text-16 text-gruen-100">{texte.gespeichert}</p> : null}
        </div>
      ) : null}
    </>
  );

  return (
    <SpielerGrenze ersatz={<Leerfeld lage="lose" text={texte.nichtVerfuegbar} weg={lernpfad} />}>
      <Suspense fallback={<LadeTafel text={texte.laedt} />}>
        <Einstufung
          kurs={kurs}
          stufen={stufenAus(z.v.einheiten)}
          einheiten={z.v.einheiten}
          zielsprache={z.v.zielsprache}
          ladeKandidaten={ladeKandidaten}
          texte={texte}
          spielerTexte={spielerTexte}
          sprache={ui}
          ziffern={z.ziffern}
          optionen={{ ...STANDARD_OPTIONEN, hoeren: z.hoeren }}
          onFertig={(e) => void fertig(e).catch(() => setGesichert(true))}
          ergebnisAnsicht={ergebnisAnsicht}
          stufenNamen={stufenNamen}
        />
      </Suspense>
    </SpielerGrenze>
  );
}
