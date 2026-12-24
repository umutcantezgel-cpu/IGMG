'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { type CSSProperties, lazy, type ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import type { AnzeigeDaten } from '@/lib/anzeige/folien';
import { anzeigeZustand, iqamaZeiten, sprachIndex, takt } from '@/lib/anzeige/plan';
import { type Folie, runde } from '@/lib/anzeige/programm';
import { berlinerDatum, naechstesGebet, restzeit, zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { useGebetstage } from '@/lib/gebetszeiten/useGebetstage';
import { GEBETE, type Gebet, type GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import { halteWach } from '@/lib/pult/wach';
import { abweichung, messeVersatz } from '@/lib/zeit/abgleich';
import { useLicht } from '../leiste/useLicht';
import type { FolienTexte } from './FolienAnsicht';
import '@/app/gestaltung/anzeige.css';

// Die Plakate stehen erst nach dem ersten Takt in der Wand: ihr Code kommt gleich nach dem Einhängen, nicht mit der Seite. Der
// Abruf wartet nicht auf die erste Folie, damit die Anzeige danach ohne Netz weiterläuft.
const plakate = () => import('./FolienAnsicht');
const FolienAnsicht = lazy(() => plakate().then((m) => ({ default: m.FolienAnsicht })));
const StilleTafel = lazy(() => plakate().then((m) => ({ default: m.StilleTafel })));

export type AnzeigeTexte = FolienTexte & {
  ort: string;
  schliessen: string;
  aktuell: string;
  naechstes: string;
  ueberschrift: string;
  aktuelleZeit: string;
  naechsteZeit: string;
  restzeit: string;
  morgen: string;
  hinweis: string;
  berechnet: string;
  offline: string;
  /** „Uhr berichtigt: {dauer}“ */
  berichtigt: string;
  namen: Record<Gebet, string>;
  arabisch: Record<Gebet, string>;
  einheitStd: string;
  einheitMin: string;
  /** Folien, Iqama, Ruhe und Freitagsmodus (AUFTRAG 3.10, B-25) */
  folien: string;
  iqama: string;
  ruheTitel: string;
  ruheText: string;
  freitagTitel: string;
  freitagText: string;
};
type Sprache = 'de' | 'tr' | 'en';
const LOCALE: Record<Sprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

/** B-10 Gebetszeit-Wechsel: Die Hervorhebung wandert per Überblendung (`dauer-wechsel`, Kurve `ease-standard`). */
const WECHSEL = 'transition-colors duration-(--dauer-wechsel) ease-standard';
/** Dauer des Einblendens für den neuen Namens- und Zeitbereich (`blendet-ein` liest `--dauer`). */
const DAUER_WECHSEL = { '--dauer': 'var(--dauer-wechsel)' } as CSSProperties;
/** Neue Folien holt die Anzeige alle fünf Minuten (statische JSON-Datei); ohne Netz bleibt der letzte Stand. */
const ABRUF_MS = 5 * 60_000;
/** Ab dieser Abweichung sagt die Anzeige, dass sie die Uhr des Geräts berichtigt: Dann soll es jemand stellen. */
const MELDE_AB_MS = 30_000;

function gueltigeDaten(d: unknown): d is AnzeigeDaten {
  const x = d as Partial<AnzeigeDaten> | null;
  return Boolean(x && Array.isArray(x.folien) && x.einstellung && typeof x.einstellung === 'object' && x.einstellung.freitag);
}

/**
 * Moschee-Bildschirm (K-08, ADR 0055): Uhr und Tageswechsel in Europe/Berlin, Restzeit bis zum nächsten Gebet. Die Daten
 * reichen 45 Tage – ohne Netz läuft die Anzeige weiter; mit Netz lädt sie nach Mitternacht neu (frische Zeiten).
 * Bild (Maße in anzeige.css): der Fliesenhimmel im Licht der laufenden Gebetszeit, unten die Fensterreihe mit den sechs
 * Zeiten. Links stehen immer Uhr und nächstes Gebet, rechts ist das Plakat in die Wand gebrannt: Seine Kante folgt den
 * Sternen des Himmels. Beim Gebetswechsel färbt sich die Wand langsam um (`himmel-wandert`), die Hervorhebung wandert eine
 * Spalte weiter (B-10); der Countdown tickt ohne Bewegung.
 * Alles folgt der Uhrzeit: Folie und Sprache wechseln an derselben Marke, also auf allen Bildschirmen gleichzeitig. Es gibt
 * nur den Sekundentakt und den Abruf, nichts wächst mit der Laufzeit.
 */
export function AnzeigeLive({
  tage: mitgebracht,
  texte,
  sprachen,
  berechnet,
  zurueckHref,
  anzeige,
  logo,
  himmel,
}: {
  tage: GebetszeitTag[];
  texte: Record<Sprache, AnzeigeTexte>;
  sprachen: Sprache[];
  berechnet: boolean;
  zurueckHref: string;
  anzeige: AnzeigeDaten;
  /** Logo als fertiges Bild vom Server (`Bild`): kein next/image-JavaScript im Browser (Z-08) */
  logo: ReactNode;
  /** Fliesenhimmel, fertig vom Server (`Himmel`): kein Ornament-JavaScript im Browser */
  himmel: ReactNode;
}) {
  const [jetzt, setJetzt] = useState<Date | null>(null);
  // Läuft der Bildschirm länger, als die mitgebrachten Tage reichen, holt er die nächsten nach
  const { tage } = useGebetstage(mitgebracht);
  const [online, setOnline] = useState(true);
  // Geht das Gerät falsch, rechnet die Anzeige mit der Zeit des Servers; ohne Netz gilt die letzte Messung
  const versatz = useRef(0);
  const [gemeldet, setGemeldet] = useState(0);
  const [daten, setDaten] = useState<AnzeigeDaten>(anzeige);

  // Neue Folien und Einstellungen ohne Neuladen übernehmen; Fehler (kein Netz) lassen den Stand unverändert. Haben sich die
  // Gebetszeiten geändert (Import, IGMG-Abgleich, ADR 0048), lädt die Anzeige neu – die Zeiten kommen mit der Seite.
  useEffect(() => {
    let aktiv = true;
    const geladenerStand = anzeige.gebetszeitenStand;
    const abrufen = async () => {
      if (!navigator.onLine) return;
      try {
        const antwort = await fetch('/api/anzeige', { cache: 'no-store' });
        if (!antwort.ok) return;
        const neu: unknown = await antwort.json();
        if (!aktiv || !gueltigeDaten(neu)) return;
        if (geladenerStand && neu.gebetszeitenStand && neu.gebetszeitenStand !== geladenerStand) window.location.reload();
        else setDaten(neu);
      } catch {
        // ohne Netz weiter mit dem letzten Stand
      }
    };
    const abgleichen = async () => {
      const neu = navigator.onLine ? await messeVersatz() : null;
      if (!aktiv || neu === null) return;
      versatz.current = neu;
      setGemeldet(Math.abs(neu) >= MELDE_AB_MS ? neu : 0);
    };
    void abgleichen();
    const uhrwerk = window.setInterval(() => {
      void abrufen();
      void abgleichen();
    }, ABRUF_MS);
    return () => {
      aktiv = false;
      window.clearInterval(uhrwerk);
    };
  }, [anzeige.gebetszeitenStand]);

  useEffect(() => {
    void plakate().catch(() => undefined);
    // Der Bildschirm in der Moschee soll nicht dunkel werden
    const wach = halteWach();
    return () => wach.lasseLos();
  }, []);

  useEffect(() => {
    let vorher = { datum: '', versatz: 0 };
    let faellig = false;
    const tick = () => {
      const n = new Date(Date.now() + versatz.current);
      const neu = { datum: berlinerDatum(n), versatz: versatz.current };
      // Springt das Datum, weil die Uhr gerade berichtigt wurde, ist kein neuer Tag: Sonst lüde die Seite endlos neu
      faellig ||= vorher.datum !== '' && neu.versatz === vorher.versatz && neu.datum !== vorher.datum;
      vorher = neu;
      setJetzt(n);
      // Neuer Tag und Netz vorhanden → neu laden (frische Daten); sonst offline mit dem Vorrat weiter
      if (faellig && navigator.onLine) window.location.reload();
    };
    const erst = window.setTimeout(tick, 0);
    const sekunde = window.setInterval(tick, 1000);
    const netz = () => setOnline(navigator.onLine);
    const taste = (e: KeyboardEvent) => {
      if (e.key === 'Escape') window.location.href = zurueckHref;
    };
    window.addEventListener('online', netz);
    window.addEventListener('offline', netz);
    document.addEventListener('keydown', taste);
    return () => {
      window.clearTimeout(erst);
      window.clearInterval(sekunde);
      window.removeEventListener('online', netz);
      window.removeEventListener('offline', netz);
      document.removeEventListener('keydown', taste);
    };
  }, [zurueckHref]);

  // Die Runde gilt ab dem Beginn des Takts: Endet ein Termin, während seine Folie steht, springt nichts
  const schlag = jetzt ? takt(jetzt, daten.einstellung) : null;
  const beginn = schlag?.beginn.getTime() ?? null;
  const folien = beginn === null ? [] : runde(daten.folien, daten.programm, new Date(beginn));
  const heuteDatum = jetzt ? berlinerDatum(jetzt) : null;
  const i = heuteDatum ? tage.findIndex((d) => d.datum === heuteDatum) : -1;
  const heute = i >= 0 ? tage[i] : null;
  const morgen = i >= 0 ? (tage[i + 1] ?? null) : null;
  // Das Skript im Kopf setzt das Licht einmal, der Bildschirm läuft aber tagelang – hier wandert es weiter
  useLicht(heute ?? undefined, jetzt);
  // B-25: im Gebetsfenster (Ezan bis Iqama + Ruhe) keine Folien; Freitagsmodus um das Freitagsgebet
  // Ohne Folien und ohne Iqama-Angaben zeigt die Anzeige nur Uhr und Gebetszeiten
  const cmsAktiv = folien.length > 0 || Object.keys(daten.einstellung.iqama).length > 0;
  const plan = cmsAktiv && jetzt && heute ? anzeigeZustand(heute.datum, heute, folien, daten.einstellung, jetzt) : null;
  const folie = plan?.modus === 'folien' && plan.folieId ? (folien.find((f) => f.id === plan.folieId) ?? null) : null;
  const danach = folie ? folien[(folien.indexOf(folie) + 1) % folien.length] : null;
  const sprache = sprachen[schlag ? sprachIndex(schlag.nummer, folie ? folien.length : 1, sprachen.length) : 0] ?? sprachen[0];
  const t = texte[sprache];
  const naechstes =
    jetzt && heute
      ? naechstesGebet({ datum: heute.datum, zeiten: heute }, morgen ? { datum: morgen.datum, zeiten: morgen } : null, jetzt, true)
      : null;
  // Mit dem Sonnenaufgang endet die Zeit des Morgengebets: Bis zum Mittag läuft keine, dann nennt die Anzeige das nächste Gebet
  const begonnen =
    jetzt && heute ? [...GEBETE].reverse().find((g) => zeitpunkt(heute.datum, heute[g]).getTime() <= jetzt.getTime()) : undefined;
  const aktuell = begonnen && begonnen !== 'gunes' ? begonnen : null;
  const rest = naechstes ? restzeit(naechstes.restMs) : null;
  const restText = rest ? `${rest.stunden ? `${rest.stunden}${t.einheitStd} ` : ''}${rest.minuten}${t.einheitMin}` : '';
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    jetzt ? new Intl.DateTimeFormat(LOCALE[sprache], { timeZone: 'Europe/Berlin', ...o }).format(jetzt) : '';
  // Vor der Hydrierung Platzhalter in voller Breite: kein spätes LCP und keine Verschiebung (K-12)
  const uhr = fmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) || '––:––';
  const datum = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const naechstesZeit = naechstes && (naechstes.morgen ? morgen : heute)?.[naechstes.gebet];
  const status = aktuell
    ? t.aktuelleZeit.replace('{gebet}', t.namen[aktuell])
    : naechstes
      ? t.naechsteZeit.replace('{gebet}', t.namen[naechstes.gebet])
      : '';
  // Vor dem ersten Takt der Tag des Servers, danach nur noch heute: lieber keine Zeit als eine von gestern
  const zeiten = heute ?? (jetzt ? null : (tage[1] ?? tage[0]));
  const iqama = zeiten ? iqamaZeiten(zeiten.datum, zeiten, daten.einstellung) : {};

  // B-10: Gewechselt wird erst, wenn ein bekanntes Gebet auf ein anderes folgt. Der Sprung von „noch keine Zeit“
  // (vor dem Einhängen) auf das erste Gebet ist kein Wechsel und bleibt ohne Bewegung.
  const kennung = naechstes ? `${naechstes.morgen ? 'morgen' : 'heute'}-${naechstes.gebet}` : null;
  const [merke, setMerke] = useState<{ kennung: string | null; gewechselt: boolean }>({ kennung: null, gewechselt: false });
  if (kennung !== merke.kennung) {
    setMerke({ kennung, gewechselt: merke.gewechselt || (merke.kennung !== null && kennung !== null) });
  }
  const gewechselt = merke.gewechselt;
  const wechsel = gewechselt ? WECHSEL : undefined;

  const still = plan !== null && plan.modus !== 'folien' ? plan : null;
  // Vor dem ersten Takt ist der Platz schon vergeben, wenn es Folien gibt: Die Uhr springt nicht
  const belegt = Boolean(folie) || still !== null || (!jetzt && (daten.folien.length > 0 || hatProgramm(daten)));

  // Fliesenblende: Das neue Plakat schiebt sich über das alte; das alte geht, sobald die Bewegung zu Ende ist
  const blatt = folie ? { schluessel: `${folie.id}-${sprache}`, folie, sprache } : null;
  const [lage, setLage] = useState<{ vorn: Blatt | null; hinten: Blatt | null }>({ vorn: null, hinten: null });
  if (blatt?.schluessel !== lage.vorn?.schluessel) setLage({ vorn: blatt, hinten: blatt ? lage.vorn : null });

  return (
    <div
      lang={sprache}
      data-belegt={belegt || undefined}
      style={{ '--tag-x': `${(ortImTag(heute, jetzt) * 100).toFixed(1)}%` } as CSSProperties}
      className="az @container bg-gruen-950 text-tinte"
    >
      <div className="az-himmel relative isolate overflow-clip bg-licht-1 text-licht-text">
        <div aria-hidden className="absolute inset-0 -z-10 buehne-himmel" />
        {himmel}
        <div className="az-spalte">
          <header className="az-kopfzeile">
            <span className="az-logo">{logo}</span>
            {/* Telefon: Name und Ort fest zweizeilig – ein schriftbreitenabhängiger Umbruch würde beim Schrifttausch springen (CLS) */}
            <div className="flex flex-col">
              <h1>IGMG Wetzlar</h1>
              <span>{t.ort}</span>
            </div>
            <div className="az-hinweise">
              {berechnet ? <span className="bg-warnung-toenung text-warnung">{t.berechnet}</span> : null}
              {!online ? <span className="bg-info-toenung text-info">{t.offline}</span> : null}
              {gemeldet ? (
                <span className="bg-warnung-toenung text-warnung">{t.berichtigt.replace('{dauer}', dauerText(gemeldet, sprache))}</span>
              ) : null}
              <Link href={zurueckHref} aria-label={t.schliessen} title={t.hinweis} className="az-schliessen">
                <X aria-hidden />
              </Link>
            </div>
          </header>
          <section aria-label={t.ort} className="az-uhr">
            <p className="az-datum">{datum || '\u00a0'}</p>
            <p className={klassen('uhr-mass', !jetzt && 'opacity-15')}>{uhr}</p>
            {/* Die Minute läuft als Linie unter der Uhr */}
            <span aria-hidden className="az-minute">
              <span style={{ transform: `scaleX(${jetzt ? (jetzt.getSeconds() || 60) / 60 : 0})` }} />
            </span>
          </section>
          {/* Nächstes Gebet: blendet bei jedem Gebetswechsel neu ein (B-10), der Countdown tickt ohne Bewegung */}
          <section aria-label={t.naechstes} className="az-naechstes">
            <span className="az-marke">{t.naechstes}</span>
            <div key={kennung ?? 'ohne'} style={DAUER_WECHSEL} className={klassen(gewechselt && 'blendet-ein')}>
              <strong>{naechstes ? t.namen[naechstes.gebet] : '\u00a0'}</strong>
              <span className="zeit">{naechstesZeit ?? '––:––'}</span>
              <span className="az-rest">
                {naechstes ? `${t.restzeit.replace('{zeit}', restText)}${naechstes.morgen ? ` (${t.morgen})` : ''}` : '\u00a0'}
              </span>
            </div>
          </section>
        </div>
        {belegt ? (
          <section aria-label={t.folien} aria-live="off" className="az-buehne">
            <Suspense fallback={null}>
              {still ? (
                // Ruhe zum Gebet bzw. Freitagsmodus: ein stiller Hinweis, ohne Bewegung (B-25)
                <div className="az-lage" data-taglicht>
                  <StilleTafel
                    licht={still.modus === 'ruhe' ? still.gebet : 'ogle'}
                    wort={still.modus === 'ruhe' ? t.ruheTitel : ''}
                    titel={still.modus === 'ruhe' ? t.namen[still.gebet] : t.freitagTitel}
                    arabisch={still.modus === 'ruhe' ? t.arabisch[still.gebet] : null}
                    iqama={still.modus === 'ruhe' && still.iqama ? `${t.iqama} ${still.iqama}` : null}
                    text={still.modus === 'ruhe' ? t.ruheText : t.freitagText}
                  />
                </div>
              ) : (
                <>
                  {lage.hinten ? (
                    <div key={lage.hinten.schluessel} aria-hidden lang={lage.hinten.sprache} className="az-lage" data-taglicht>
                      <div className="az-innen">
                        <FolienAnsicht folie={lage.hinten.folie} sprache={lage.hinten.sprache} texte={texte[lage.hinten.sprache]} />
                      </div>
                    </div>
                  ) : null}
                  {lage.vorn ? (
                    <div
                      key={lage.vorn.schluessel}
                      lang={lage.vorn.sprache}
                      data-kommt={lage.hinten ? '' : undefined}
                      className="az-lage"
                      data-taglicht
                      onAnimationEnd={() => setLage((l) => ({ ...l, hinten: null }))}
                    >
                      <div className="az-innen">
                        <FolienAnsicht folie={lage.vorn.folie} sprache={lage.vorn.sprache} texte={texte[lage.vorn.sprache]} />
                      </div>
                    </div>
                  ) : null}
                  {/* Das nächste Bild lädt schon jetzt, damit es beim Wechsel da ist */}
                  {danach?.art === 'bild' ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img hidden src={danach.bild.url} alt="" />
                  ) : null}
                </>
              )}
            </Suspense>
          </section>
        ) : null}
      </div>

      {/* Fensterreihe (ADR 0055): In der dunklen Wand stehen sechs Bogenfenster, jedes zeigt den Himmel seiner Gebetszeit.
          Das laufende Gebet hat das höchste Fenster mit goldenem Rahmen, das nächste einen goldenen Rahmen ohne Überhöhe. */}
      <main className="az-wand">
        <h2 className="sr-only">{t.ueberschrift}</h2>
        <ul>
          {GEBETE.map((g) => {
            const istAktuell = aktuell === g;
            const istNaechstes = !istAktuell && naechstes?.gebet === g && !naechstes.morgen;
            const zeigtIqama = g !== 'gunes' && Boolean(iqama[g]);
            return (
              <li key={g} data-licht={g} aria-current={istAktuell ? 'time' : undefined} className="az-fenster">
                <span aria-hidden className="az-rahmen">
                  <span className={klassen('bogenform', wechsel, istAktuell || istNaechstes ? 'bg-gold' : 'bg-gruen-800')} />
                  <span className="bogenform bg-size-[100%_112%] buehne-himmel" />
                </span>
                <span className="az-name">
                  <span>{t.namen[g]}</span>
                  {/* feste Höhe (eine Zeile): der spätere Tausch der Schrift verschiebt nichts (CLS) */}
                  <span dir="rtl" lang="ar">
                    {t.arabisch[g]}
                  </span>
                </span>
                <span className="az-zeit zeit">{zeiten?.[g]}</span>
                {/* Unter der Zeit: Iqama, falls angegeben (MN-14: sonst ausgeblendet), und die Rolle (Aktuell, Nächstes) */}
                <span
                  key={istAktuell ? 'aktuell' : istNaechstes ? 'naechstes' : 'ruht'}
                  style={DAUER_WECHSEL}
                  data-leer={istAktuell || istNaechstes || zeigtIqama ? undefined : ''}
                  className={klassen('az-rolle', gewechselt && 'blendet-ein')}
                >
                  {/* Mit Iqama ist für beides kein Platz; dann sagen Rahmen und Höhe des Fensters, welches gemeint ist */}
                  {istAktuell || istNaechstes ? (
                    <span className={klassen(zeigtIqama && 'sr-only')}>{istAktuell ? t.aktuell : t.naechstes}</span>
                  ) : null}
                  {zeigtIqama ? (
                    <span className="tabular-nums">
                      {t.iqama} {iqama[g]}
                    </span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
        {/* Für Hilfstechnik: die Spalten zeigen dasselbe */}
        <p role="status" className="sr-only">
          {status}
        </p>
      </main>
    </div>
  );
}

/** „+ 2 Min.“: so viel, wie die Anzeige zur Uhr des Geräts dazurechnet */
function dauerText(ms: number, sprache: Sprache) {
  const { zahl, einheit } = abweichung(ms);
  const dauer = new Intl.NumberFormat(LOCALE[sprache], { style: 'unit', unit: einheit, unitDisplay: 'short' }).format(zahl);
  return `${ms > 0 ? '+' : '−'} ${dauer}`;
}

type Blatt = { schluessel: string; folie: Folie; sprache: Sprache };

/** Gibt es Stoff für automatische Folien? (Was davon gerade gilt, entscheidet die Uhrzeit.) */
const hatProgramm = ({ programm: p }: AnzeigeDaten) => Boolean(p && (p.code || p.tage.length || p.vorkommen.length));

/**
 * Ort im Tag über den sechs Spalten (0 = links, 1 = rechts): genau zur Gebetszeit steht die Sonne über der Mitte der Spalte,
 * dazwischen wandert sie zur nächsten; vor İmsak und nach Yatsı bis Mitternacht zum Rand.
 */
function ortImTag(heute: GebetszeitTag | null, jetzt: Date | null): number {
  if (!heute || !jetzt) return 0.5;
  const marken = GEBETE.map((g) => zeitpunkt(heute.datum, heute[g]).getTime());
  const beginn = zeitpunkt(heute.datum, '00:00').getTime();
  const punkte = [beginn, ...marken, beginn + 86_400_000];
  const orte = [0, ...marken.map((_, i) => (i + 0.5) / marken.length), 1];
  const i = punkte.findLastIndex((p) => p <= jetzt.getTime());
  if (i < 0 || i >= punkte.length - 1) return i < 0 ? 0 : 1;
  const anteil = (jetzt.getTime() - punkte[i]) / Math.max(1, punkte[i + 1] - punkte[i]);
  return orte[i] + (orte[i + 1] - orte[i]) * anteil;
}
