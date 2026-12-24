'use client';

import '@/app/gestaltung/lernseiten.css';
import { BookOpen, ChevronDown, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatiere, zahl, type Ziffern } from '@/lib/lernapp/format';
import { spieleAusschnitt } from '@/lib/lernapp/koran/ausschnitt';
import type { Oberflaeche, Stufe } from '@/lib/lernapp/kurse';
import {
  type BedeutungsSprache,
  type KoranPaket,
  type KoranVerzeichnis,
  type KoranVerzeichnisEinheit,
  type KoranWortZeit,
} from '@/lib/lernapp/koran/typen';
import { ladeKoranPaket, ladeKoranVerzeichnis } from '@/lib/lernapp/lokal/koran';
import { einstellungsSpeicher } from '@/lib/lernapp/oberflaeche/einstellungen';
import { Leerfeld } from '../Leerfeld';

export type KoranPfadTexte = {
  laedt: string;
  leer: string;
  einheit: string;
  wortformen: string;
  bedeutungen: string;
  laedtEinheit: string;
  nichtGeladen: string;
  liste: string;
  stelle: string;
  bedeutungFolgt: string;
  anhoeren: string;
  lektionen: string;
  lektion: string;
  einheiten: string;
  weitereEinheiten: string;
  quellen: string;
};

type Zustand = { art: 'laedt' } | { art: 'leer'; netz: boolean } | { art: 'bereit'; v: KoranVerzeichnis };

/** Satzspiegel innerhalb der vollen Breite (wie im Lernpfad) */
const BREIT = 'mx-auto w-full max-w-(--container-inhalt) px-4 md:px-8';
/** Glasur je Stufe: die Türkis-Tafel des Kurses zuerst */
const GLASUR = ['glasur-feld-2', 'glasur-feld-0', 'glasur-feld-4'];

/** Höchstens eine Wiedergabe auf der Seite: Ein neues Wort, das Schließen einer Einheit und das Verlassen der Seite halten an. */
let laufend: (() => void) | null = null;
function halteWiedergabeAn() {
  laufend?.();
  laufend = null;
}

/**
 * Koran-Arabisch-Pfad (L6-05, PLAN §5.3, ADR 0040 Nr. 5): Stufen → Einheiten, je Stufe eine Arkade, je Einheit ein Bogen; geöffnet
 * ist er eine ruhige Papierfläche über die ganze Breite (kein Muster hinter Korantext). Einheiten ohne eine geprüfte Bedeutung liegen
 * je Stufe hinter einer zugeklappten Reihe (Welle 23), sonst führt die Seite vierzig Mal zu Wörtern, die noch nichts bedeuten dürfen.
 * Je Einheit die Wortformen in der Koranschrift (aus den gepinnten Koran-Daten, `lang="ar"`, `dir="rtl"`) mit Stelle und Bedeutung –
 * die Bedeutung nur mit zwei Freigaben; fehlt eine, steht über der Liste einmal „Bedeutung folgt“. Übungen (`koran_wort`) gibt es erst, wenn alle Bedeutungen einer Lektion freigegeben sind. Hören nur
 * aus geprüften Wortzeiten aktiver Rezitationen, nie eine Computerstimme (KERN 4.0 §4). Links sind einfache `<a>`.
 */
export function KoranPfadInsel({
  ui,
  sprache,
  adresse,
  stufen,
  texte,
  vorab,
  leer,
}: {
  ui: Oberflaeche;
  sprache: BedeutungsSprache;
  /** Adresse des Kurses (`/lern-app/<ui>/koran`) */
  adresse: string;
  stufen: Record<Stufe, string>;
  texte: KoranPfadTexte;
  /** Verzeichnis vom Server: Die Arkaden stehen schon ohne Browser-Programm da */
  vorab?: KoranVerzeichnis | null;
  /** ohne Verzeichnis: der Satz für „ohne Verbindung“ und der eine Weg weiter */
  leer: { ohneNetz: string; weg: { adresse: string; text: string } };
}) {
  const [z, setZ] = useState<Zustand>(vorab?.einheiten.length ? { art: 'bereit', v: vorab } : { art: 'laedt' });
  const [ziffern, setZiffern] = useState<Ziffern>('oestlich');

  useEffect(() => {
    let aktiv = true;
    void ladeKoranVerzeichnis(sprache).then((v) => {
      // ohne Netz bleibt stehen, was die Seite mitgebracht hat
      if (aktiv)
        setZ((alt) =>
          v?.einheiten.length ? { art: 'bereit', v } : !v && alt.art === 'bereit' ? alt : { art: 'leer', netz: navigator.onLine },
        );
    });
    void einstellungsSpeicher(ui)
      .laden()
      .then((e) => aktiv && setZiffern(e.ziffern))
      .catch(() => undefined);
    return () => {
      aktiv = false;
    };
  }, [sprache, ui]);

  useEffect(() => {
    window.addEventListener('pagehide', halteWiedergabeAn);
    return () => {
      window.removeEventListener('pagehide', halteWiedergabeAn);
      halteWiedergabeAn();
    };
  }, []);

  if (z.art === 'laedt') return <p className={`${BREIT} flex-1 bg-gruen-950 py-8 text-18 text-gruen-100`}>{texte.laedt}</p>;
  if (z.art === 'leer')
    return (
      <div className={BREIT}>
        <Leerfeld lage="offen" text={z.netz ? texte.leer : leer.ohneNetz} weg={leer.weg} />
      </div>
    );

  const f = (vorlage: string, werte: Record<string, number | string>) => formatiere(vorlage, werte, ui, ziffern);
  const abschnitte = [...new Set(z.v.einheiten.map((e) => e.stufe))].map((stufe) => ({
    stufe,
    einheiten: z.v.einheiten.filter((e) => e.stufe === stufe),
  }));

  return (
    <>
      {abschnitte.map((a, i) => {
        const geprueft = a.einheiten.filter((e) => e.bedeutungen > 0);
        const offen = a.einheiten.filter((e) => !e.bedeutungen);
        const name = `koran-${a.stufe}`;
        const arkade = (liste: KoranVerzeichnisEinheit[]) => (
          <ol className={`einheiten-arkade ${BREIT}`}>
            {liste.map((e) => (
              <li key={e.schluessel}>
                <KoranEinheit e={e} sprache={sprache} adresse={adresse} texte={texte} f={f} nummer={zahl(e.reihenfolge, ui, ziffern)} />
              </li>
            ))}
          </ol>
        );
        return (
          <section key={a.stufe} aria-labelledby={name} className={`${GLASUR[i % GLASUR.length]} flex flex-col bg-gruen-950 text-weiss`}>
            {geprueft.length ? (
              <div className="flex flex-col gap-6 pt-6 pb-10 md:gap-10 md:pb-16">
                <h3 id={name} className={`${BREIT} text-display-1 leading-none font-bold`}>
                  {stufen[a.stufe]}
                </h3>
                {arkade(geprueft)}
              </div>
            ) : null}
            {offen.length ? (
              <details className="koranreihe" data-stufe={a.stufe}>
                <summary>
                  <span className={`koranreihe-kopf ${BREIT}`}>
                    <span className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                      {geprueft.length ? null : (
                        <h3 id={name} className="text-[min(var(--text-36),9.5vw)] leading-none font-bold md:text-48">
                          {stufen[a.stufe]}
                        </h3>
                      )}
                      <span className="text-18">{f(geprueft.length ? texte.weitereEinheiten : texte.einheiten, { n: offen.length })}</span>
                    </span>
                    <ChevronDown aria-hidden className="koranreihe-pfeil size-8 shrink-0" />
                    <span aria-hidden className="koranreihe-boegen">
                      {offen.map((e) => (
                        <span key={e.schluessel} />
                      ))}
                    </span>
                  </span>
                </summary>
                <div className="pt-6 pb-10 md:pt-10 md:pb-16">{arkade(offen)}</div>
              </details>
            ) : null}
          </section>
        );
      })}
    </>
  );
}

type Format = (vorlage: string, werte: Record<string, number | string>) => string;

function KoranEinheit({
  e,
  sprache,
  adresse,
  texte,
  f,
  nummer,
}: {
  e: KoranVerzeichnisEinheit;
  sprache: BedeutungsSprache;
  adresse: string;
  texte: KoranPfadTexte;
  f: Format;
  /** laufende Nummer in den gewählten Ziffern */
  nummer: string;
}) {
  const [paket, setPaket] = useState<'zu' | 'laedt' | 'fehlt' | KoranPaket>('zu');
  const thema = e.thema[sprache] ?? e.thema.de ?? e.schluessel;

  function oeffnen(offen: boolean) {
    if (!offen) halteWiedergabeAn();
    if (!offen || paket !== 'zu') return;
    setPaket('laedt');
    void ladeKoranPaket(sprache, e).then((p) => setPaket(p ?? 'fehlt'));
  }
  // schon geöffnet, bevor das Programm da war (die Bögen stehen im HTML)
  const bogen = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (bogen.current?.open) oeffnen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur einmal beim Übernehmen der Seite
  }, []);

  return (
    <details ref={bogen} className="tornische" onToggle={(ev) => oeffnen(ev.currentTarget.open)} data-einheit={e.schluessel}>
      <summary>
        <span aria-hidden className="zeit text-display-1 leading-none">
          {nummer}
        </span>
        <span className="tornische-name">
          <span className="font-bold text-balance">
            <span className="sr-only">{f(texte.einheit, { n: e.reihenfolge })}: </span>
            {thema}
          </span>
          <span className="text-16">{f(texte.wortformen, { n: e.woerter })}</span>
        </span>
      </summary>
      <div className="flex flex-col gap-6 bg-weiss px-4 py-6 text-tinte md:px-8 md:py-10">
        {paket === 'zu' || paket === 'laedt' ? (
          <p className="text-18 text-tinte-2">{texte.laedtEinheit}</p>
        ) : paket === 'fehlt' ? (
          <p className="text-18 text-tinte-2">{texte.nichtGeladen}</p>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
              <h4 className="text-30 font-bold">{texte.liste}</h4>
              {/* einmal für die ganze Liste, nicht unter jedem Wort */}
              <p className="flex flex-wrap gap-x-4 text-16 text-tinte-2">
                {e.bedeutungen ? <span>{f(texte.bedeutungen, { n: e.bedeutungen, gesamt: e.woerter })}</span> : null}
                {paket.woerter.some((w) => !w.bedeutung) ? <span data-bedeutung="folgt">{texte.bedeutungFolgt}</span> : null}
              </p>
            </div>
            {/* von rechts nach links wie der Vers: Die Wortformen einer Einheit können aufeinander folgen (Sure 1) */}
            <ol dir="rtl" className="wortwand">
              {paket.woerter.map((w) => (
                <li key={w.stelle} dir="ltr" data-stelle={w.stelle}>
                  {w.text ? (
                    <span lang="ar" dir="rtl" className="font-quran text-arabisch-1">
                      {w.text}
                    </span>
                  ) : null}
                  {w.bedeutung ? (
                    <span className="text-18 font-bold" data-bedeutung="ja">
                      {w.bedeutung}
                    </span>
                  ) : null}
                  <span className="text-16 text-tinte-2">{f(texte.stelle, { stelle: w.stelle })}</span>
                  {w.zeit && w.text ? <Anhoeren zeit={w.zeit} text={texte.anhoeren} /> : null}
                </li>
              ))}
            </ol>
            {paket.lektionen.length ? (
              <>
                <h4 className="text-24 font-bold">{texte.lektionen}</h4>
                <ul className="flex flex-wrap gap-3">
                  {paket.lektionen.map((l, i) => (
                    <li key={l.schluessel}>
                      <a
                        href={`${adresse}/ueben?l=${encodeURIComponent(l.schluessel)}`}
                        className="inline-flex min-h-12 druck items-center gap-2 rounded-pill border-2 border-gruen-950 px-5 text-18 font-bold text-gruen-950 no-underline hover:bg-gruen-950 hover:text-weiss"
                      >
                        <BookOpen aria-hidden className="size-5" />
                        {f(texte.lektion, { n: i + 1 })}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            <p className="text-16 text-tinte-2">
              {texte.quellen} {paket.quellen.join(' · ')}
            </p>
          </>
        )}
      </div>
    </details>
  );
}

/** Wort aus einer geprüften Rezitation abspielen (Ausschnitt nach Wortzeiten, Ende je Bildschirmbild); nie eine Computerstimme. */
function Anhoeren({ zeit, text }: { zeit: KoranWortZeit; text: string }) {
  function spiele() {
    halteWiedergabeAn();
    laufend = spieleAusschnitt(new Audio(zeit.adresse), zeit);
  }
  return (
    <button
      type="button"
      onClick={spiele}
      className="inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-pill px-3 text-gruen-800 hover:bg-gruen-50 focus-visible:outline-2 focus-visible:outline-gruen-950"
    >
      <Volume2 aria-hidden className="size-5" />
      <span className="sr-only">{text}</span>
    </button>
  );
}
