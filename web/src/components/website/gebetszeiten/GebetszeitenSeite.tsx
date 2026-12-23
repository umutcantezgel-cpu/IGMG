'use client';

import { Check, Info, RotateCcw } from 'lucide-react';
import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { useLicht } from '@/components/website/leiste/useLicht';
import { TagesbogenBeiBedarf } from '@/components/website/start/TagesbogenBeiBedarf';
import type { TagesbogenTexte } from '@/components/website/start/TagesbogenLive';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { berlinerDatum, naechstesGebet, type NaechstesGebet, uhrzeitBerlin, zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { GEBETE, type Gebet, type GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import { useJetzt } from '@/lib/zeit/useJetzt';
import { GebetszeitenTabs, type TabSchluessel } from './GebetszeitenTabs';
import { Tagesbahnen } from './Tagesbahnen';
import { Tageslauf, type TageslaufTexte, zwischen } from './Tageslauf';
import { abschnittsDauern, fuelle, gewichtNachNaehe, naechstesSchluessel, restzeitText, ZEIT_BREITE, ZEIT_PLATZHALTER } from './zeiten';
import { GEBET_ZEICHEN } from './zeichen';

/** Fertig übersetzte Texte aus messages; Platzhalter wie {name} füllt die Komponente (K-12). */
export type GebetszeitenSeiteTexte = {
  /** „{name} (morgen)“: Das nächste Gebet liegt am Folgetag (nach Isha), damit die Zeit nicht mit der heutigen Tafel verwechselt wird. */
  naechstesMorgen: string;
  verbleibt: string;
  restStunden: string;
  restMinuten: string;
  /** Kennung „Nächstes Gebet“ (Leiste): in der Überschrift des Bereichs und an der nächsten Zeit der Tafel. */
  naechstesTag: string;
  badgeInfo: string;
  /** Name der Tafel für Hilfstechnik (Leiste, listeHeute). */
  listeHeute: string;
  /** Titel und Beschreibung des Tagesbogens (start.bogenTitel, start.bogenBeschreibung). */
  bogenTitel: string;
  bogenBeschreibung: string;
  /** Marke nach Isha rechts im Bogen (start.bogenJetzt, ST-4) */
  bogenJetzt: string;
  /** Locale für Datum und Hidschri im Tagesbogen. */
  bogenLocale: string;
  /** Kopfzeilen des Tagesbogens je Kalendertag, auf dem Server berechnet (H-L01) */
  tageszeilen?: Record<string, string>;
  /** „berechnet (vorläufig)“, solange die Zeiten nicht bestätigt sind – steht immer neben den Zeiten */
  stand?: string;
  namen: Record<Gebet, string>;
  /** Arabische Namen als Schriftbild der Bahnen */
  arabisch: Record<Gebet, string>;
  beschreibungen: Record<Gebet, string>;
  /** Der ziehbare Stern und die Vorschau (Welle 19, B3) */
  lauf: TageslaufTexte;
  ansichtAria: string;
  tabs: Record<TabSchluessel, string>;
};

/**
 * Tagesbogen ohne Karte auf der grünen Platte: Seine Linien und Punkte nehmen die Farben aus den Tokens, hier werden sie
 * für die dunkle Glasur umgestellt (Gold = verstrichener Tag und nächstes Gebet, Weiß = Beschriftung).
 */
const BOGEN_AUF_GRUEN =
  'rounded-none! border-0! bg-transparent! p-0! shadow-none! [--color-gruen-100:var(--color-gold)] [--color-gruen-50:var(--tag-gruen-950)] [--background-color-gruen-100:var(--color-gold)] [--background-color-weiss:var(--tag-gruen-950)] [--border-color-gruen-700:var(--color-gold)] [--color-gruen-700:var(--color-gold)] [--color-gruen-800:var(--tag-papier)] [--text-color-gruen-700:var(--color-gold)] [--text-color-gruen-800:var(--tag-papier)] [--color-linie:color-mix(in_oklab,var(--tag-papier)_45%,transparent)] [--color-rand:var(--tag-papier)] [--color-sand:var(--tag-gruen-950)] [--color-tinte-2:var(--tag-papier)] [--color-tinte:var(--tag-papier)] [--color-weiss:var(--tag-gruen-950)]';

export type GebetszeitenSeiteProps = {
  /** Tageszeiten von gestern bis 45 Tage voraus (Abfrage ladeGebetszeitenFenster). */
  tage: GebetszeitTag[];
  /** Kalendertag des Servers beim Rendern; bis zur Hydrierung und ohne Browserzeit gilt er. */
  referenz: string;
  texte: GebetszeitenSeiteTexte;
  panels: Record<'ort' | 'monat' | 'qibla' | 'einstellungen', ReactNode>;
  /** Überschrift der Seite (h1) */
  titel: ReactNode;
  /** Datum, Ort und „Vollbild“; während der Vorschau steht dort, welche Stunde zu sehen ist */
  kopfzeile: ReactNode;
  /** Fliesen der sechs Tagesbahnen, auf dem Server gerechnet */
  muster?: Record<Gebet, ReactNode>;
  /** Gitter der Kalenderplatte im Reiter Heute, auf dem Server gerechnet */
  blattMuster?: ReactNode;
  /** Zeile gleich unter den Tagesbahnen (die Moschee, ob sie offen ist) */
  unterZeiten?: ReactNode;
  /** Inhalt unter den Reitern (Erinnerung einrichten) */
  nachReitern?: ReactNode;
};

/**
 * Gebetszeiten im Browser: oben die Tagesbahnen mit dem nächsten Gebet und der Restzeit, im Tab Heute die sechs Zeiten als
 * große Zeilen neben dem Tagesbogen (ruhig, B-10). Uhrzeit, nächstes Gebet und Restzeit rechnet der Browser aus den
 * zwischengespeicherten Tageszeiten (K-08). Bis zur Hydrierung stehen Platzhalter („–“, die Uhrzeit als „––:––“ in ihrer
 * Größe), und die Zeilen stehen alle gleich kräftig, damit nichts springt (K-12, kein CLS). Danach wechseln dieselben Elemente
 * nur ihren Text (Z-08: kein neues, später gezeichnetes LCP-Element beim Wiederbesuch).
 */
export function GebetszeitenSeite({
  tage,
  referenz,
  texte,
  panels,
  titel,
  kopfzeile,
  muster,
  blattMuster,
  unterZeiten,
  nachReitern,
}: GebetszeitenSeiteProps) {
  const jetzt = useJetzt();
  const datum = jetzt ? berlinerDatum(jetzt) : referenz;
  const gefunden = tage.findIndex((t) => t.datum === datum);
  const index =
    gefunden >= 0
      ? gefunden
      : Math.max(
          0,
          tage.findIndex((t) => t.datum === referenz),
        );
  const heute = tage[index];
  const morgen = tage[index + 1];
  const naechstes =
    heute && jetzt
      ? naechstesGebet({ datum: heute.datum, zeiten: heute }, morgen ? { datum: morgen.datum, zeiten: morgen } : null, jetzt, true)
      : null;
  // B-10: Gewechselt ist nur ein echter Wechsel von Gebet oder Tagesteil; der erste Wert nach der Hydrierung zählt nicht.
  // Der Merker wird beim Rendern fortgeschrieben (Muster „Information aus vorherigem Rendern“), nicht im Effekt: So wirken
  // Einblendung und Überblendung schon in dem Durchgang, der die neue Hervorhebung zeigt.
  const wechsel = naechstes ? `${naechstes.gebet}-${naechstes.morgen ? 'morgen' : 'heute'}` : null;
  const [merker, setMerker] = useState<{ wechsel: string | null; gewechselt: boolean }>({ wechsel, gewechselt: false });
  let gewechselt = merker.gewechselt;
  if (merker.wechsel !== wechsel) {
    gewechselt = merker.wechsel !== null && wechsel !== null;
    setMerker({ wechsel, gewechselt });
  }
  // Vorschau: Wer den Stern zieht, sieht die Seite im Licht einer anderen Stunde. `offen` hält die laufende Bahn offen.
  const [vorschau, setVorschau] = useState<{ licht: Gebet; offen: string | undefined } | null>(null);
  const [seitenlicht, setSeitenlicht] = useState<Gebet | null>(null);
  const regler = useRef<HTMLInputElement>(null);
  const zeigeLicht = useCallback(
    (licht: Gebet) => setVorschau((v) => (v?.licht === licht ? v : { licht, offen: v ? v.offen : document.documentElement.dataset.licht })),
    [],
  );
  const offen = vorschau?.offen;
  const beende = useCallback(() => {
    // Erst das Licht der echten Uhr, dann die Bahnen: Sonst stünde für ein Bild die falsche Bahn offen
    if (offen) document.documentElement.dataset.licht = offen;
    // Der Knopf „Jetzt“ verschwindet gleich: Sein Fokus geht an den Stern zurück
    if (document.activeElement?.closest('.tageslauf-seitenkopf button')) regler.current?.focus({ preventScroll: true });
    setVorschau(null);
    setSeitenlicht(null);
  }, [offen]);
  // Die Bühne wechselt sofort, der Rest der Seite einen Wimpernschlag später: Ihn neu zu färben kostet ein altes Telefon mehrere
  // Bilder, und wer schnell durch den Tag zieht, soll dabei nicht hängen bleiben.
  const gezeigt = vorschau?.licht;
  useEffect(() => {
    if (!gezeigt) return;
    const nach = setTimeout(() => setSeitenlicht(gezeigt), 140);
    return () => clearTimeout(nach);
  }, [gezeigt]);
  // Ohne Leiste auf dieser Seite hält sie selbst das Licht aktuell: Die laufende Bahn wechselt mit. In der Vorschau bekommt es
  // die Mitte der gezeigten Zeit, also nur an den sechs Grenzen einen neuen Wert; Gebet und Restzeit oben rechnen mit `jetzt`.
  const lichtZeit = useMemo(() => {
    if (!seitenlicht || !heute) return null;
    const dauer = abschnittsDauern(heute)[GEBETE.indexOf(seitenlicht)] ?? 0;
    return new Date(zeitpunkt(heute.datum, heute[seitenlicht]).getTime() + dauer * 30_000);
  }, [seitenlicht, heute]);
  useLicht(heute, lichtZeit ?? jetzt);
  if (!heute) return null;

  const zeitTag = naechstes ? (naechstes.morgen ? morgen : heute) : undefined;
  const naechstesName = naechstes
    ? naechstes.morgen
      ? fuelle(texte.naechstesMorgen, { name: texte.namen[naechstes.gebet] })
      : texte.namen[naechstes.gebet]
    : '–';
  const naechsteZeit = naechstes && zeitTag ? zeitTag[naechstes.gebet] : ZEIT_PLATZHALTER;
  const verbleibt = naechstes ? restzeitText(naechstes.restMs, { stunden: texte.restStunden, minuten: texte.restMinuten }) : '–';
  // Ohne alleHref zeigt der Tagesbogen keinen Link; das Pflichtfeld bleibt leer. Das Datum steht groß auf dem Blatt darüber.
  const bogenTexte: TagesbogenTexte = {
    titel: texte.bogenTitel,
    beschreibung: texte.bogenBeschreibung,
    jetzt: texte.bogenJetzt,
    namen: texte.namen,
    listeHeute: texte.listeHeute,
    alle: '',
    locale: texte.bogenLocale,
  };
  // „Mi., 23. Dez. · 14. Radschab 1448 AH“: Das Kalenderblatt zeigt beide Zählungen untereinander
  const [datumText = '', hijriText = ''] = (texte.tageszeilen?.[heute.datum] ?? '').split(' · ');

  const minute = jetzt ? minutenAus(uhrzeitBerlin(jetzt)) : null;
  const stand = texte.stand ? (
    <span className="inline-flex items-center gap-1.5 text-18 font-bold md:text-20">
      <Info aria-hidden className="size-5 shrink-0" />
      {texte.stand}
    </span>
  ) : null;

  return (
    <>
      <div data-licht={gezeigt} className="licht-folgt relative isolate bg-licht-1 text-licht-text print:bg-transparent">
        <div className="tageslauf-seitenkopf mx-auto flex max-w-(--container-inhalt) flex-wrap items-end justify-between gap-x-10 gap-y-1 px-4 pt-3 md:gap-y-4 md:px-8 md:pt-6">
          {titel}
          <div className="relative flex-1 md:flex-none">
            <div className={klassen('flex flex-wrap items-center justify-between gap-x-8 gap-y-2', vorschau && 'invisible')}>
              {kopfzeile}
            </div>
            {vorschau ? (
              <div className="absolute inset-0 flex items-center justify-between gap-x-2 md:right-auto md:gap-x-8 md:whitespace-nowrap lg:right-0 lg:left-auto">
                <p className="flex min-w-0 flex-col text-16 leading-snug md:text-20">
                  <span className="text-18 font-bold md:text-20">{texte.lauf.vorschau}</span>
                  <span className="text-licht-text-2">{zwischen(vorschau.licht, texte.namen, texte.lauf.zwischen)}</span>
                </p>
                <button
                  type="button"
                  onClick={beende}
                  className="inline-flex min-h-12 shrink-0 druck cursor-pointer items-center gap-2 rounded-pill bg-licht-knopf px-5 text-18 font-bold text-licht-knopf-text outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1"
                >
                  <RotateCcw aria-hidden className="size-5" />
                  {texte.lauf.jetzt}
                </button>
              </div>
            ) : null}
          </div>
        </div>
        <Tagesbahnen
          bemessung={tage.find((t) => t.datum === referenz) ?? heute}
          zeiten={heute}
          minute={minute}
          namen={texte.namen}
          arabisch={texte.arabisch}
          beschreibungen={texte.beschreibungen}
          muster={muster}
          vorschau={gezeigt}
          offen={offen}
          lauf={
            <Tageslauf
              zeiten={heute}
              minute={minute}
              namen={texte.namen}
              texte={texte.lauf}
              vorschau={gezeigt ?? null}
              onLicht={zeigeLicht}
              onEnde={beende}
              regler={regler}
            />
          }
        >
          <section aria-labelledby="gz-naechstes" className="px-5 pt-2 pb-6 md:px-8 md:pt-6 md:pb-24 lg:px-(--innen) lg:pt-0 lg:pb-0">
            {/* Name, Zeit und Restzeit gehören zu einem Gebet: Bei jedem echten Wechsel blenden sie neu ein (B-10). Der erste
              Wert nach der Hydrierung hängt nichts neu ein, er ersetzt nur die Platzhalter (Z-08, naechstesSchluessel). */}
            <div
              key={naechstesSchluessel(wechsel, gewechselt)}
              className={klassen('@container flex min-w-0 flex-col gap-3 max-lg:max-w-[34rem] md:gap-4', gewechselt && 'blendet-ein')}
              style={gewechselt ? ({ '--dauer': 'var(--dauer-wechsel)' } as CSSProperties) : undefined}
            >
              <h2
                id="gz-naechstes"
                className="flex min-h-[1.875rem] flex-wrap items-baseline justify-between gap-x-2 md:flex-col md:items-start md:gap-1"
              >
                <span className="font-text text-18 font-bold tracking-normal text-licht-text-2 md:text-20">{texte.naechstesTag}</span>{' '}
                {/* „Fajr (morgen)“ ist am Telefon zu lang für die Zeile: Kleiner bleibt der Name daneben und die Uhrzeit, wo sie war */}
                <span
                  className={klassen(
                    'block leading-none font-bold md:text-display-2',
                    naechstes?.morgen ? 'text-[length:min(1.5rem,6.8cqi)]' : 'text-30',
                  )}
                >
                  {naechstesName}
                </span>
              </h2>
              {/* Z-08: Das Feld ist schon im statischen HTML so breit wie jede Uhrzeit (Muster in tabellarischen Ziffern);
                Platzhalter und Zeit wechseln nur den Text des inneren Elements – kein Layoutsprung, kein neues Element. */}
              <p className="my-2 uhr-mass wand:text-[min(36.4cqi,30svh)]">
                <span data-muster={ZEIT_BREITE} className="breite-nach-muster">
                  <span>{naechsteZeit}</span>
                </span>
              </p>
              <p className="flex flex-row flex-wrap items-baseline justify-between gap-x-6 gap-y-1 md:max-xl:flex-col xl:flex-nowrap">
                <span className="zeit text-24 leading-tight md:text-30">{fuelle(texte.verbleibt, { zeit: verbleibt })}</span>
                {stand}
              </p>
            </div>
          </section>
        </Tagesbahnen>
      </div>
      {unterZeiten ? <div className="mx-auto max-w-(--container-inhalt) px-4 md:px-8 lg:pt-4">{unterZeiten}</div> : null}
      {/* Das neue Feld gleitet seitlich herein (`reiterfeld`); ohne Rand davor schöbe es die Seite am Telefon kurz auf */}
      <div className="overflow-x-clip">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-12 px-4 pt-6 pb-abschnitt-klein md:px-8 md:pt-abschnitt-klein">
          <GebetszeitenTabs
            ansichtAria={texte.ansichtAria}
            labels={texte.tabs}
            panels={{
              heute: (
                <div className="grid items-stretch gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)]">
                  {/* Am Telefon stehen die sechs Zeiten schon in den Tagesbahnen; die Liste bleibt dort für Hilfstechnik */}
                  <div className="flex min-w-0 flex-col gap-4 max-md:sr-only">
                    {stand}
                    <HeuteTafel heute={heute} naechstes={naechstes} jetzt={jetzt} texte={texte} gewechselt={gewechselt} />
                  </div>
                  {/* Kalenderblatt: Tag in beiden Zählungen, darunter der Tagesbogen in Gold auf Grün (Farben über die Tokens) */}
                  <div className="relative isolate -mx-4 flex min-w-0 flex-col justify-between gap-10 overflow-clip bg-zypresse px-4 py-10 text-weiss md:mx-0 md:rounded-lg md:p-8">
                    {blattMuster}
                    <p className="flex min-h-[5.5rem] flex-col gap-2">
                      <span className="text-20 font-bold md:text-24">{datumText}</span>
                      <span className="font-display text-display-2 font-bold text-balance text-gold">{hijriText}</span>
                    </p>
                    <TagesbogenBeiBedarf ruhig tage={tage} referenz={referenz} texte={bogenTexte} className={BOGEN_AUF_GRUEN} />
                  </div>
                </div>
              ),
              ort: panels.ort,
              monat: panels.monat,
              qibla: panels.qibla,
              einstellungen: panels.einstellungen,
            }}
          />
          {nachReitern}
        </div>
      </div>
    </>
  );
}

/**
 * Die sechs Tageszeiten als große Zeilen (Reiter „Heute“): vorn die Uhrzeit, ihre Strichstärke zeigt die Nähe. Das nächste
 * Gebet liegt als Band im Licht seiner Zeit und trägt die Kennung, Vergangenes ist licht mit Häkchen. Zwischen md und lg sind
 * die Zeilen selbst die Tagesbahnen: Jede liegt im Licht ihrer Zeit und erlischt, wenn sie vorbei ist. Am Telefon hört die Liste
 * nur die Hilfstechnik (`sr-only`), dort steht sie in Tinte auf Papier. Die Hervorhebung wandert nur nach einem echten Wechsel
 * (`gewechselt`), beim ersten Setzen sofort.
 */
function HeuteTafel({
  heute,
  naechstes,
  jetzt,
  texte,
  gewechselt,
}: {
  heute: GebetszeitTag;
  naechstes: NaechstesGebet | null;
  jetzt: Date | null;
  texte: GebetszeitenSeiteTexte;
  gewechselt: boolean;
}) {
  return (
    <ul aria-label={texte.listeHeute} className="border-tinte lg:border-b-2">
      {GEBETE.map((g) => {
        const ist = naechstes !== null && !naechstes.morgen && naechstes.gebet === g;
        const bis = jetzt ? (zeitpunkt(heute.datum, heute[g]).getTime() - jetzt.getTime()) / 60_000 : null;
        const vergangen = bis !== null && bis <= 0;
        const Icon = vergangen ? Check : GEBET_ZEICHEN[g];
        const gewicht = bis === null ? 600 : vergangen ? 400 : ist ? 900 : gewichtNachNaehe(bis);
        return (
          <li
            key={g}
            data-gebet={g}
            data-licht={g}
            aria-current={ist ? 'time' : undefined}
            className={klassen(
              'tageszeile relative grid min-h-24 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-5 border-tinte py-3 max-md:bg-papier max-md:text-tinte md:min-h-28 md:gap-x-8 md:max-lg:-mx-8 md:max-lg:px-8 lg:border-t-2',
              vergangen
                ? 'md:text-tinte-3 md:max-lg:border-t-2'
                : 'md:max-lg:bg-linear-to-r md:max-lg:from-licht-1 md:max-lg:to-licht-2 md:max-lg:text-licht-text',
              ist && 'md:text-licht-text lg:-mx-6 lg:bg-licht-1 lg:px-6',
              gewechselt && 'transition-colors duration-(--dauer-wechsel)',
            )}
          >
            {ist ? <span aria-hidden className="absolute inset-y-0 left-0 w-2 bg-licht-knopf" /> : null}
            <span className="zeit text-[2.75rem] leading-none md:text-[clamp(3.5rem,4.6vw,4.25rem)]" style={{ fontWeight: gewicht }}>
              {heute[g]}
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 md:gap-x-3">
                <h3 className="text-24 leading-tight md:text-30" style={{ fontWeight: gewicht }}>
                  {texte.namen[g]}
                </h3>
                {g === 'gunes' ? (
                  <span className="rounded-pill border-2 border-current px-2 text-16 leading-snug font-bold">{texte.badgeInfo}</span>
                ) : null}
              </div>
              {ist ? (
                <span className="inline-flex items-center gap-1.5 text-18 leading-snug font-bold">
                  <Achtstern size={18} className="shrink-0" />
                  {texte.naechstesTag}
                </span>
              ) : (
                <span className={klassen('text-18 leading-snug', !vergangen && 'text-tinte-2 md:max-lg:text-licht-text-2')}>
                  {texte.beschreibungen[g]}
                </span>
              )}
            </div>
            <Icon aria-hidden className="size-7 shrink-0 md:size-8" />
          </li>
        );
      })}
    </ul>
  );
}
