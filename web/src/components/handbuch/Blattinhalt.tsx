'use client';

import '@/app/gestaltung/handbuch.css';
import { ArrowLeft, ArrowRight, BookMarked } from 'lucide-react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { type MouseEvent, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type Orte, ortZu, selbeSeite, type Stelle } from '@/lib/handbuch/orte';
import type { Blattdaten } from '@/lib/handbuch/typen';
import { type Blatthoehe, freieHoehe, merkeSterne, schalteTaste, setzeBlatt, tasteAn } from './blattstand';
import { Kapitel } from './Kapitel';
import { Kapitelhand } from './Kapitelhand';
import { type Blatttexte, type Kapiteltexte, setze } from './texte';
import { zeige, type Zeigen } from './zeigen';

/** Schon aufgeschlagene Kapitel, je Quelle (sie trägt die Sprache): Zurückblättern braucht keinen Weg zum Server */
const gelesen = new Map<string, Blattdaten>();

/** Bilder im Kapitel, deren Ziffern auf der offenen Seite stehen können */
const bilderZu = (d: Blattdaten, pfad: string) =>
  [...d.kapitel.bloecke, ...d.kapitel.abschnitte.flatMap((a) => a.bloecke)].flatMap((b) => {
    const a = b.art === 'bild' ? d.aufnahmen[b.bild] : undefined;
    return b.art === 'bild' && a?.ziele.length && selbeSeite(a.pfad, pfad) ? [{ bild: b.bild, ziele: a.ziele }] : [];
  });

/**
 * Inhalt des Blatts: das Kapitel zur offenen Seite, darunter die Nachbarn und der Weg in den Band. Lädt erst, wenn jemand das Blatt
 * öffnet. Passt ein Bild des Kapitels zur Seite, legt „Zeig es mir“ dessen Ziffern auf die echten Knöpfe.
 */
export default function Blattinhalt({
  orte,
  regal,
  quelle,
  texte,
  kapiteltexte,
  ebene,
  hoehe,
}: {
  orte: Orte;
  regal: string;
  quelle: string;
  texte: Blatttexte;
  kapiteltexte: Kapiteltexte;
  ebene: RefObject<HTMLDivElement | null>;
  hoehe: Blatthoehe;
}) {
  const pfad = usePathname();
  const ort = ortZu(orte, pfad);
  // Von Hand aufgeschlagenes Kapitel, nur bis zum nächsten Seitenwechsel
  const [wahl, setWahl] = useState<{ pfad: string; stelle: Stelle }>();
  const stelle = wahl?.pfad === pfad ? wahl.stelle : ort;
  const schluessel = stelle ? `${stelle.band}#${stelle.anker}` : '';
  const [stand, setStand] = useState<{ schluessel: string; daten?: Blattdaten; fehler?: true }>();
  const [versuch, setVersuch] = useState(0);
  const ausVorrat = gelesen.get(quelle + schluessel);
  const daten = ausVorrat ?? stand?.daten;
  // Nicht noch einmal in `gelesen` nachsehen: Der Compiler merkt sich die Antwort, und das Kapitel bliebe blass
  const laedt = !ausVorrat && stand?.schluessel !== schluessel;
  const fehlt = stand?.schluessel === schluessel && stand.fehler;
  const wurzel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!schluessel || gelesen.has(quelle + schluessel)) return;
    const abbruch = new AbortController();
    const [band, kapitel] = schluessel.split('#');
    fetch(`${quelle}${quelle.includes('?') ? '&' : '?'}${new URLSearchParams({ band: band!, kapitel: kapitel! })}`, {
      signal: abbruch.signal,
    })
      .then(async (a) => {
        if (!a.ok) throw new Error(String(a.status));
        const neu = (await a.json()) as Blattdaten;
        gelesen.set(quelle + schluessel, neu);
        setStand({ schluessel, daten: neu });
      })
      .catch(() => {
        if (!abbruch.signal.aborted) setStand({ schluessel, fehler: true });
      });
    return () => abbruch.abort();
  }, [schluessel, quelle, versuch]);

  // Ein neues Kapitel beginnt oben
  useLayoutEffect(() => {
    wurzel.current?.parentElement?.scrollTo({ top: 0, behavior: 'instant' });
  }, [daten]);

  const [sterne, setSterne] = useState<{ gefunden: readonly number[]; bild: string }>();
  const zeigen = useRef<Zeigen>(undefined);
  const raeume = useCallback(() => {
    zeigen.current?.weg();
    zeigen.current = undefined;
    merkeSterne(undefined);
    setSterne(undefined);
  }, []);
  // Seitenwechsel oder anderes Kapitel: Die Sternchen gehören zur alten Stelle
  useEffect(() => {
    return () => {
      zeigen.current?.weg();
      zeigen.current = undefined;
      merkeSterne(undefined);
      setSterne(undefined);
    };
  }, [pfad, schluessel]);

  const bilder = daten ? bilderZu(daten, pfad) : [];
  const sternImBlatt = (bild: string, nr: number) =>
    wurzel.current?.querySelector(`[data-fuer="${bild}"] > [data-schritt="${nr}"] .hb-nummer .sternform`);
  const fliegeAus = (welches: (typeof bilder)[number]): Zeigen | undefined => {
    if (!ebene.current) return undefined;
    raeume();
    // Ganz groß deckte das Blatt am Telefon die Stellen zu
    if (hoehe === 'gross') setzeBlatt({ hoehe: 'halb' });
    const z = zeige(ebene.current, welches.ziele, (nr) => sternImBlatt(welches.bild, nr), freieHoehe);
    zeigen.current = z;
    merkeSterne(raeume);
    setSterne({ gefunden: z.gefunden, bild: welches.bild });
    return z;
  };
  const springe = (nr: number, bild: string, fokus: boolean): boolean => {
    const welches = bilder.find((b) => b.bild === bild);
    if (!welches) return false;
    const z = zeigen.current && sterne?.bild === bild ? zeigen.current : fliegeAus(welches);
    if (!z?.gefunden.includes(nr)) return false;
    // Am Telefon macht sich das Blatt klein, damit die Stelle zu sehen ist
    setzeBlatt({ hoehe: 'klein' });
    requestAnimationFrame(() => z.springe(nr, fokus));
    return true;
  };

  /** Sprünge im Text (`#anker`) blättern im Blatt, statt die Seite zu verlassen */
  const blaettere = (e: MouseEvent<HTMLElement>) => {
    const { kapitelsprung: anker, imband } = (e.target as Element).closest<HTMLElement>('[data-kapitelsprung]')?.dataset ?? {};
    if (!anker || !daten || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setWahl({ pfad, stelle: { band: imband ?? daten.band.band, anker } });
  };

  if (!stelle) return null;
  if (fehlt || !daten)
    return (
      <div role="status" className="hb-laedt">
        <p>{fehlt ? texte.fehler : texte.laedt}</p>
        {fehlt ? (
          <button
            type="button"
            className="hb-leise"
            onClick={() => {
              setStand(undefined);
              setVersuch(versuch + 1);
            }}
          >
            {texte.nochmal}
          </button>
        ) : null}
      </div>
    );
  const erstes = bilder[0];
  const bandpfad = `${regal}/${daten.band.band}`;
  // Die Hülle spricht die Sprache der Seite, nur der Text des Bands ist deutsch
  const nurDeutsch = daten.band.nurDeutsch ? { ui: document.documentElement.lang } : undefined;
  const deutsch = nurDeutsch && 'de';
  return (
    <div ref={wurzel} data-hoehe={hoehe} onClickCapture={blaettere} aria-busy={laedt} className="hb-blattinhalt">
      {wahl?.pfad === pfad ? (
        <button type="button" onClick={() => setWahl(undefined)} className="hb-leise">
          <ArrowLeft aria-hidden className="size-5" />
          {texte.zurueck}
        </button>
      ) : null}
      <p lang={deutsch} className="hb-herkunft">
        {daten.band.titel}
      </p>
      <h3 lang={deutsch} className="hb-blatttitel">
        {daten.kapitel.titel}
      </h3>
      {nurDeutsch ? <p className="hb-entwurf">{texte.nurDeutsch}</p> : null}
      {daten.band.entwurf ? <p className="hb-entwurf">{texte.entwurf}</p> : null}
      {erstes ? (
        <div className="hb-zeigen">
          <button
            type="button"
            onClick={() => (sterne ? raeume() : fliegeAus(erstes))}
            aria-pressed={sterne !== undefined}
            className="hb-zeigknopf druck"
          >
            <span aria-hidden className="sternform" />
            {sterne ? texte.wegnehmen : texte.zeigen}
          </button>
          <p role="status">{sterne ? texte.markiert[sterne.gefunden.length] : null}</p>
        </div>
      ) : null}
      <Kapitelhand texte={kapiteltexte} beiSchritt={(nr, bild) => springe(nr, bild, false)}>
        <Kapitel
          kapitel={daten.kapitel}
          titel={false}
          r={{
            aufnahmen: daten.aufnahmen,
            texte: kapiteltexte,
            wege: daten.wege,
            nurDeutsch,
            bandpfad,
            ohneAnker: true,
            zumSchritt: (nr, bild) =>
              sterne?.bild === bild && sterne.gefunden.includes(nr) ? (
                <button type="button" data-eigen="" onClick={() => springe(nr, bild, true)} className="hb-sprung">
                  {setze(texte.zurStelle, nr)}
                </button>
              ) : null,
          }}
        />
      </Kapitelhand>
      <nav aria-label={texte.mehr} className="hb-mehr">
        {daten.nachbarn.length ? (
          <>
            <h3>{texte.mehr}</h3>
            <ul>
              {daten.nachbarn.map((n) => (
                <li key={`${n.band}${n.anker}`}>
                  <NextLink
                    href={`${regal}/${n.band ?? daten.band.band}#${n.anker}`}
                    prefetch={false}
                    lang={deutsch}
                    data-kapitelsprung={n.anker}
                    data-imband={n.band}
                  >
                    {n.titel}
                    <ArrowRight aria-hidden className="size-5" />
                  </NextLink>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        <NextLink href={`${bandpfad}#${stelle.anker}`} prefetch={false} className="hb-ganz">
          <BookMarked aria-hidden className="size-6" />
          {texte.ganzerBand}
        </NextLink>
      </nav>
      <label className="hb-taste">
        <input type="checkbox" defaultChecked={tasteAn()} onChange={(e) => schalteTaste(e.target.checked)} />
        {texte.taste}
      </label>
    </div>
  );
}
