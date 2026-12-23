'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';
import type { AnzeigeDaten } from '@/lib/anzeige/folien';
import { anzeigeZustand, iqamaZeiten } from '@/lib/anzeige/plan';
import { berlinerDatum, naechstesGebet, restzeit, zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { GEBETE, type Gebet, type GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import { useLicht } from '../leiste/useLicht';
import { FolienAnsicht } from './FolienAnsicht';

export type AnzeigeTexte = {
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
  versQuelle: string;
  hadithQuelle: string;
  uebersetzung: string;
};
type Sprache = 'de' | 'tr' | 'en';
const LOCALE: Record<Sprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

/** B-10 Gebetszeit-Wechsel: Die Hervorhebung wandert per Überblendung (`dauer-wechsel`, Kurve `ease-standard`). */
const WECHSEL = 'transition-colors duration-(--dauer-wechsel) ease-standard';
/** Dauer des Einblendens für den neuen Namens- und Zeitbereich (`blendet-ein` liest `--dauer`). */
const DAUER_WECHSEL = { '--dauer': 'var(--dauer-wechsel)' } as CSSProperties;
/** B-25: Folien blenden langsamer über (Auftritt), nur außerhalb des Gebetsfensters. */
const DAUER_FOLIE = { '--dauer': 'var(--dauer-auftritt)' } as CSSProperties;
/** Neue Folien holt die Anzeige alle fünf Minuten (statische JSON-Datei); ohne Netz bleibt der letzte Stand. */
const ABRUF_MS = 5 * 60_000;

function gueltigeDaten(d: unknown): d is AnzeigeDaten {
  const x = d as Partial<AnzeigeDaten> | null;
  return Boolean(x && Array.isArray(x.folien) && x.einstellung && typeof x.einstellung === 'object' && x.einstellung.freitag);
}

/**
 * Moschee-Bildschirm (K-08, ADR 0055): Uhr und Tageswechsel in Europe/Berlin, Sprache wechselt alle 10 s (de/tr), Restzeit
 * bis zum nächsten Gebet. Die Daten reichen 45 Tage – ohne Netz läuft die Anzeige weiter; mit Netz lädt sie nach Mitternacht
 * neu (frische Zeiten).
 * Bild: oben der Fliesenhimmel im Licht der laufenden Gebetszeit mit der großen Uhr und dem nächsten Gebet, unten die
 * Fensterreihe mit den sechs Zeiten. Beim Gebetswechsel färbt sich die ganze Wand langsam um (`himmel-wandert`), die Hervorhebung wandert
 * eine Spalte weiter (B-10); beim ersten Laden steht alles sofort da, der Countdown tickt ohne Bewegung. Folien stehen auf
 * einer weißen Tafel, nie auf dem Muster; die Uhr rückt dann links daneben.
 */
export function AnzeigeLive({
  tage,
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
  const [index, setIndex] = useState(0);
  const [online, setOnline] = useState(true);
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
    const takt = window.setInterval(() => void abrufen(), ABRUF_MS);
    return () => {
      aktiv = false;
      window.clearInterval(takt);
    };
  }, [anzeige.gebetszeitenStand]);

  useEffect(() => {
    const geladenAm = berlinerDatum(new Date());
    const tick = () => {
      const n = new Date();
      setJetzt(n);
      // Neuer Tag und Netz vorhanden → neu laden (frische Daten); sonst offline mit dem Vorrat weiter
      if (berlinerDatum(n) !== geladenAm && navigator.onLine) window.location.reload();
    };
    const erst = window.setTimeout(tick, 0);
    const sekunde = window.setInterval(tick, 1000);
    const sprache = window.setInterval(() => setIndex((i) => (i + 1) % sprachen.length), 10_000);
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
      window.clearInterval(sprache);
      window.removeEventListener('online', netz);
      window.removeEventListener('offline', netz);
      document.removeEventListener('keydown', taste);
    };
  }, [sprachen.length, zurueckHref]);

  const sprache = sprachen[index] ?? sprachen[0];
  const t = texte[sprache];
  const heuteDatum = jetzt ? berlinerDatum(jetzt) : null;
  const i = heuteDatum ? tage.findIndex((d) => d.datum === heuteDatum) : -1;
  const heute = i >= 0 ? tage[i] : null;
  const morgen = i >= 0 ? (tage[i + 1] ?? null) : null;
  // Das Skript im Kopf setzt das Licht einmal, der Bildschirm läuft aber tagelang – hier wandert es weiter
  useLicht(heute ?? undefined, jetzt);
  const naechstes =
    jetzt && heute
      ? naechstesGebet({ datum: heute.datum, zeiten: heute }, morgen ? { datum: morgen.datum, zeiten: morgen } : null, jetzt, true)
      : null;
  const aktuell =
    jetzt && heute
      ? ([...GEBETE].reverse().find((g) => g !== 'gunes' && zeitpunkt(heute.datum, heute[g]).getTime() <= jetzt.getTime()) ?? null)
      : null;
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
  const zeiten = heute ?? tage[1] ?? tage[0];
  // B-25: im Gebetsfenster (Ezan bis Iqama + Ruhe) keine Folien; Freitagsmodus um das Freitagsgebet
  // Ohne gepflegte Folien und ohne Iqama-Angaben bleibt die Anzeige wie bisher (nur Uhr und Gebetszeiten)
  const cmsAktiv = daten.folien.length > 0 || Object.keys(daten.einstellung.iqama).length > 0;
  const plan = cmsAktiv && jetzt && heute ? anzeigeZustand(heute.datum, heute, daten.folien, daten.einstellung, jetzt) : null;
  const iqama = zeiten ? iqamaZeiten(zeiten.datum, zeiten, daten.einstellung) : {};
  const folie = plan?.modus === 'folien' && plan.folieId ? (daten.folien.find((f) => f.id === plan.folieId) ?? null) : null;
  const folienTexte = { versQuelle: t.versQuelle, hadithQuelle: t.hadithQuelle, uebersetzung: t.uebersetzung };

  // B-10: Gewechselt wird erst, wenn ein bekanntes Gebet auf ein anderes folgt. Der Sprung von „noch keine Zeit“
  // (vor dem Einhängen) auf das erste Gebet ist kein Wechsel und bleibt ohne Bewegung.
  const kennung = naechstes ? `${naechstes.morgen ? 'morgen' : 'heute'}-${naechstes.gebet}` : null;
  const [merke, setMerke] = useState<{ kennung: string | null; gewechselt: boolean }>({ kennung: null, gewechselt: false });
  if (kennung !== merke.kennung) {
    setMerke({ kennung, gewechselt: merke.gewechselt || (merke.kennung !== null && kennung !== null) });
  }
  const gewechselt = merke.gewechselt;
  const wechsel = gewechselt ? WECHSEL : undefined;

  /** Nächstes Gebet: Name groß, Zeit und Restzeit; blendet bei jedem Gebetswechsel neu ein (B-10), der Countdown tickt ohne Bewegung */
  const naechstesBlock = (klein: boolean) => (
    <section aria-label={t.naechstes} className="flex flex-col">
      <span className="text-20 font-bold text-licht-text-2 @5xl:text-24 @7xl:text-30">{t.naechstes}</span>
      <div key={kennung ?? 'ohne'} style={DAUER_WECHSEL} className={klassen('flex flex-col', gewechselt && 'blendet-ein')}>
        <strong
          className={klassen(
            'leading-titel font-display font-bold',
            klein ? 'text-36 @7xl:text-anzeige-64' : 'text-48 @5xl:text-anzeige-64 @7xl:text-anzeige-96 @5xl:portrait:text-anzeige-96',
          )}
        >
          {naechstes ? t.namen[naechstes.gebet] : '\u00a0'}
        </strong>
        <span
          className={klassen(
            'zeit',
            klein ? 'text-30 @7xl:text-48' : 'text-36 @5xl:text-48 @7xl:text-anzeige-64 @5xl:portrait:text-anzeige-64',
          )}
        >
          {naechstesZeit ?? '––:––'}
        </span>
        <span className={klassen('mt-2 text-20 tabular-nums @5xl:text-24', klein ? '@7xl:text-30' : '@7xl:text-36 @5xl:portrait:text-36')}>
          {naechstes ? `${t.restzeit.replace('{zeit}', restText)}${naechstes.morgen ? ` (${t.morgen})` : ''}` : '\u00a0'}
        </span>
      </div>
    </section>
  );
  const belegt = Boolean(folie) || (plan !== null && plan.modus !== 'folien');

  return (
    <div
      lang={sprache}
      data-belegt={belegt || undefined}
      style={{ '--tag-x': `${(ortImTag(heute, jetzt) * 100).toFixed(1)}%` } as CSSProperties}
      className="@container flex min-h-dvh flex-col bg-gruen-950 text-tinte"
    >
      <div className="relative isolate flex flex-1 flex-col overflow-clip bg-licht-1 text-licht-text">
        <div aria-hidden className="absolute inset-0 -z-10 buehne-himmel" />
        {himmel}
        <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-4 @3xl:px-8 @5xl:py-6 @7xl:px-12">
          {/* Telefon: Name und Ort fest zweizeilig – ein schriftbreitenabhängiger Umbruch würde beim Schrifttausch springen (CLS) */}
          <div className="flex items-center gap-4 @7xl:gap-6">
            <span className="flex shrink-0 rounded-md bg-weiss p-1">{logo}</span>
            <div className="flex flex-col">
              <h1 className="text-24 leading-tight font-bold whitespace-nowrap @5xl:text-30 @7xl:text-36">IGMG Wetzlar</h1>
              <span className="text-18 leading-snug text-licht-text-2 @5xl:text-20 @7xl:text-24">{t.ort}</span>
            </div>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-4">
            {berechnet ? (
              <span className="rounded-pill bg-warnung-toenung px-3 py-0.5 text-18 font-bold text-warnung">{t.berechnet}</span>
            ) : null}
            {!online ? <span className="rounded-pill bg-info-toenung px-3 py-0.5 text-18 font-bold text-info">{t.offline}</span> : null}
            <Link
              href={zurueckHref}
              aria-label={t.schliessen}
              title={t.hinweis}
              className="flex size-14 items-center justify-center rounded-pill bg-licht-knopf text-licht-knopf-text outline-licht-text hover:text-licht-knopf-text motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-eintritt motion-safe:hover:rotate-90"
            >
              <X aria-hidden className="size-7" />
            </Link>
          </div>
        </header>

        <div
          className={klassen(
            'grid flex-1 items-center gap-x-12 gap-y-8 px-4 pt-4 pb-28 @3xl:px-8 @3xl:pb-16 @5xl:pb-[8cqi] @7xl:gap-x-20 @7xl:px-12',
            belegt ? '@5xl:landscape:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]' : '@5xl:landscape:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]',
          )}
        >
          <div className="flex flex-col gap-8 @5xl:gap-10">
            <section aria-label={t.ort} className="@container">
              <p className="mb-5 text-20 font-bold text-licht-text tabular-nums @xl:text-24 @4xl:mb-10 @4xl:text-36">{datum || '\u00a0'}</p>
              <p className={klassen('uhr-mass', !jetzt && 'opacity-15')}>{uhr}</p>
              {/* Die Minute läuft als Linie unter der Uhr */}
              <span aria-hidden className="mt-6 block h-1.5 bg-licht-text/20 @4xl:mt-10">
                <span
                  className="block h-full origin-left bg-licht-text motion-safe:transition-transform motion-safe:duration-1000 motion-safe:ease-linear"
                  style={{ transform: `scaleX(${jetzt ? (jetzt.getSeconds() || 60) / 60 : 0})` }}
                />
              </span>
            </section>
            {belegt ? naechstesBlock(true) : null}
          </div>
          {plan && plan.modus !== 'folien' ? (
            // Ruhe zum Gebet bzw. Freitagsmodus: ein stiller Hinweis, ohne Überblendung (B-25)
            <section aria-label={t.folien} className="flex flex-col gap-4 rounded-lg bg-weiss p-8 text-tinte @5xl:gap-6 @7xl:p-14">
              <p className="leading-titel font-display text-36 font-bold text-balance @5xl:text-anzeige-64 @7xl:text-anzeige-96">
                {plan.modus === 'ruhe' ? `${t.ruheTitel} · ${t.namen[plan.gebet]}` : t.freitagTitel}
              </p>
              {plan.modus === 'ruhe' && plan.iqama ? (
                <p className="zeit text-36 @5xl:text-48 @7xl:text-anzeige-64">
                  {t.iqama} {plan.iqama}
                </p>
              ) : null}
              <p className="text-20 text-pretty text-tinte-2 @5xl:text-30 @7xl:text-36">
                {plan.modus === 'ruhe' ? t.ruheText : t.freitagText}
              </p>
            </section>
          ) : folie ? (
            <section
              aria-label={t.folien}
              aria-live="off"
              className="@container relative flex min-h-60 flex-col self-stretch overflow-hidden rounded-lg bg-weiss px-6 py-6 text-tinte @5xl:px-10"
            >
              {/* B-25: Überblendung beim Folienwechsel; reduzierte Bewegung → sofort */}
              <div key={folie.id} style={DAUER_FOLIE} className="blendet-ein flex min-h-0 flex-1 flex-col">
                <FolienAnsicht folie={folie} sprache={sprache} texte={folienTexte} />
              </div>
            </section>
          ) : (
            naechstesBlock(false)
          )}
        </div>
      </div>

      {/* Fensterreihe (ADR 0055): In der dunklen Wand stehen sechs Bogenfenster, jedes zeigt den Himmel seiner Gebetszeit.
          Das laufende Gebet hat das höchste Fenster mit goldenem Rahmen, das nächste einen goldenen Rahmen ohne Überhöhe. */}
      <main className="relative -mt-px bg-gruen-950 @3xl:px-8 @3xl:pb-6 @5xl:landscape:px-[1.5cqi] @5xl:landscape:pb-[1.2cqi]">
        <h2 className="sr-only">{t.ueberschrift}</h2>
        <ul className="grid @3xl:grid-cols-3 @3xl:gap-6 @5xl:landscape:grid-cols-6 @5xl:landscape:items-end @5xl:landscape:gap-[1cqi]">
          {GEBETE.map((g) => {
            const istAktuell = aktuell === g;
            const istNaechstes = !istAktuell && naechstes?.gebet === g && !naechstes.morgen;
            const zeigtIqama = g !== 'gunes' && Boolean(iqama[g]);
            return (
              <li
                key={g}
                data-licht={g}
                aria-current={istAktuell ? 'time' : undefined}
                className={klassen(
                  // Telefon: Zeile (Name links, Zeit rechts) im Licht ihrer Zeit; ab 768 px Fenster
                  'relative isolate grid grid-cols-[1fr_auto] items-center gap-x-6 bg-linear-to-r from-licht-1 to-licht-2 px-4 py-3 text-licht-text @3xl:flex @3xl:flex-col @3xl:justify-end @3xl:bg-none @3xl:px-2 @3xl:pt-20 @3xl:pb-10 @3xl:text-center @5xl:portrait:pt-[9cqi] @5xl:portrait:pb-[5cqi] @5xl:landscape:pt-[4.6cqi] @5xl:landscape:pb-[2.6cqi]',
                  istAktuell && '@5xl:landscape:-mt-[4cqi] @5xl:landscape:pb-[4.6cqi]',
                )}
              >
                <span aria-hidden className="absolute inset-0 -z-10 hidden @3xl:block">
                  <span
                    className={klassen('absolute inset-0 bogenform', wechsel, istAktuell || istNaechstes ? 'bg-gold' : 'bg-gruen-800')}
                  />
                  <span className="absolute inset-1.5 bogenform bg-size-[100%_112%] buehne-himmel @5xl:landscape:inset-[0.4cqi]" />
                </span>
                <span className="flex w-full flex-wrap items-baseline justify-between gap-x-2 @3xl:flex-col-reverse @3xl:items-center">
                  <span className="text-24 leading-tight font-bold wrap-anywhere @5xl:portrait:text-[3.6cqi] @5xl:landscape:text-[1.9cqi]">
                    {t.namen[g]}
                  </span>
                  <span
                    dir="rtl"
                    lang="ar"
                    // feste Höhe (eine Zeile): der spätere Tausch der Schrift verschiebt nichts (CLS)
                    className="block h-lh overflow-visible font-kufi text-24 leading-tight text-licht-text-2 @5xl:portrait:text-[3.6cqi] @5xl:landscape:text-[1.9cqi]"
                  >
                    {t.arabisch[g]}
                  </span>
                </span>
                <span className="zeit text-36 leading-none @3xl:mt-2 @3xl:text-48 @5xl:portrait:text-[9cqi] @5xl:landscape:mt-[0.5cqi] @5xl:landscape:text-[4.7cqi]">
                  {zeiten?.[g]}
                </span>
                {/* Unter der Zeit: Iqama, falls angegeben (MN-14: sonst ausgeblendet), und die Rolle (Aktuell, Nächstes) */}
                <span
                  key={istAktuell ? 'aktuell' : istNaechstes ? 'naechstes' : 'ruht'}
                  style={DAUER_WECHSEL}
                  className={klassen(
                    'col-span-2 flex-wrap items-baseline gap-x-3 text-18 leading-snug font-bold @3xl:mt-1 @3xl:min-h-lh @3xl:justify-center @5xl:portrait:text-[2.4cqi] @5xl:landscape:text-[max(1.125rem,1.3cqi)]',
                    istAktuell || istNaechstes || zeigtIqama ? 'flex' : 'hidden @3xl:flex',
                    gewechselt && 'blendet-ein',
                  )}
                >
                  {istAktuell || istNaechstes ? <span>{istAktuell ? t.aktuell : t.naechstes}</span> : null}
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
