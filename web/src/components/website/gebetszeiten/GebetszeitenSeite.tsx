'use client';
'use no memo';

import '@/app/gestaltung/tageslauf.css';
import { Check, Info, RotateCcw } from 'lucide-react';
import {
  type ComponentProps,
  type ComponentType,
  type CSSProperties,
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Achtstern } from '@/components/website/Icons';
import { useLicht } from '@/components/website/leiste/useLicht';
import { TagesbogenBeiBedarf } from '@/components/website/start/TagesbogenBeiBedarf';
import type { TagesbogenTexte } from '@/components/website/start/TagesbogenLive';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { freitagGilt } from '@/lib/gebetszeiten/freitag';
import { uhrzeitBerlin, zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { GEBETE, type Gebet, type GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import { useGebetstage } from '@/lib/gebetszeiten/useGebetstage';
import { Freitagszeile, type FreitagTexte } from './Freitagszeile';
import { GebetszeitenTabs, type TabSchluessel } from './GebetszeitenTabs';
import { Laufband } from './Laufband';
import { Tagesbahnen } from './Tagesbahnen';
import type { Tageslauf as TageslaufArt, TageslaufTexte } from './Tageslauf';
import { Tageswahl } from './Tageswahl';
import { sternminute, Vorschautafel } from './Vorschautafel';
import {
  abschnittsDauern,
  fuelle,
  gewichtNachNaehe,
  naechstesSchluessel,
  restzeitText,
  type Tagwahl,
  tagesblatt,
  ZEIT_BREITE,
  ZEIT_PLATZHALTER,
  zwischen,
} from './zeiten';
import { GEBET_ZEICHEN } from './zeichen';

/** Der ziehbare Stern lädt nach den Uhrzeiten (K-12); ohne Netz und ohne Vorrat bleibt das Band ohne Stern stehen */
const Tageslauf = lazy<ComponentType<ComponentProps<typeof TageslaufArt>>>(() =>
  import('./Tageslauf').then(
    (m) => ({ default: m.Tageslauf }),
    () => ({ default: Laufband }),
  ),
);

/** Fertig übersetzte Texte aus messages; Platzhalter wie {name} füllt die Komponente (K-12). */
export type GebetszeitenSeiteTexte = {
  /** „{name} (morgen)“: Das nächste Gebet liegt am Folgetag (nach Isha), damit die Zeit nicht mit der heutigen Tafel verwechselt wird. */
  naechstesMorgen: string;
  /** „{name} (heute)“, solange die Zeiten von morgen dastehen */
  naechstesHeute: string;
  /** Tageswahl: Gruppenname, „Morgen“, Name der Liste von morgen und die Kalendertage („24 Aralık Per“) */
  tageswahl: { aria: string; morgen: string; liste: string; tage: Record<string, string> };
  freitag: FreitagTexte;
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

/** Der gezeigte Tag und, sobald einmal geblättert wurde, der Tag davor mit seiner letzten Minute */
type Blatt = {
  nr: number;
  tag: GebetszeitTag | undefined;
  minute: number | null;
  bereit: boolean;
  davor: { tag: GebetszeitTag; minute: number | null } | null;
};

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
  /** Zeichnung der Freitagszeile, auf dem Server gerechnet */
  freitagBild?: ReactNode;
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
  tage: mitgebracht,
  referenz,
  texte,
  panels,
  titel,
  kopfzeile,
  muster,
  blattMuster,
  freitagBild,
  unterZeiten,
  nachReitern,
}: GebetszeitenSeiteProps) {
  const { jetzt, tage, bekannt } = useGebetstage(mitgebracht);
  // Umblättern (Welle 20, D2): Nach dem Nachtgebet stehen die Zeiten von morgen da, von Hand geht es jederzeit
  const [wahl, setWahl] = useState<Tagwahl | null>(null);
  const lage = tagesblatt(tage, referenz, jetzt, wahl);
  const heute = lage?.heute;
  const naechstes = lage?.naechstes ?? null;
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
  // Der Tag, der beim Umblättern abzieht. Der erste Wert nach der Hydrierung blättert nicht, und um Mitternacht bleibt der Tag stehen.
  const minuteEcht = jetzt ? minutenAus(uhrzeitBerlin(jetzt)) : null;
  const minute = lage?.davor ? null : minuteEcht;
  const bereit = jetzt !== null;
  const [blatt, setBlatt] = useState<Blatt>({ nr: 0, tag: lage?.tag, minute, bereit, davor: null });
  if (blatt.tag !== lage?.tag || blatt.minute !== minute || blatt.bereit !== bereit) {
    const wendet = blatt.bereit && bereit && blatt.tag !== undefined && lage !== null && blatt.tag.datum !== lage.tag.datum;
    setBlatt({
      nr: blatt.nr + (wendet ? 1 : 0),
      tag: lage?.tag,
      minute,
      bereit,
      davor: wendet && blatt.tag ? { tag: blatt.tag, minute: blatt.minute } : blatt.davor,
    });
  }
  // Vorschau: Wer den Stern zieht, sieht die Seite im Licht einer anderen Stunde. `echt` ist das Licht der laufenden Zeit, deren
  // Bahn so lange offen bleibt.
  const [vorschau, setVorschau] = useState<{ licht: Gebet; echt: string | undefined } | null>(null);
  const [seitenlicht, setSeitenlicht] = useState<Gebet | null>(null);
  const regler = useRef<HTMLInputElement>(null);
  const [stern] = useState(sternminute);
  const zeigeLicht = useCallback(
    (licht: Gebet, minute: number) => {
      stern.setze(minute);
      setVorschau((v) => (v?.licht === licht ? v : { licht, echt: v ? v.echt : document.documentElement.dataset.licht }));
    },
    [stern],
  );
  const echt = vorschau?.echt;
  const offen = lage?.offen ?? echt;
  const beende = useCallback(() => {
    // Erst das Licht der echten Uhr, dann die Bahnen: Sonst stünde für ein Bild die falsche Bahn offen
    if (echt) document.documentElement.dataset.licht = echt;
    // Der Knopf „Jetzt“ verschwindet gleich: Sein Fokus geht an den Stern zurück
    if (document.activeElement?.closest('.tageslauf-seitenkopf button')) regler.current?.focus({ preventScroll: true });
    setVorschau(null);
    setSeitenlicht(null);
  }, [echt]);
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
  const lichtMs =
    seitenlicht && heute
      ? zeitpunkt(heute.datum, heute[seitenlicht]).getTime() + (abschnittsDauern(heute)[GEBETE.indexOf(seitenlicht)] ?? 0) * 30_000
      : null;
  const lichtZeit = useMemo(() => (lichtMs === null ? null : new Date(lichtMs)), [lichtMs]);
  useLicht(heute, lichtZeit ?? jetzt);
  if (!lage || !heute) return null;

  const { tag, istMorgen, morgen, davor } = lage;
  const zeitTag = naechstes ? (naechstes.morgen ? morgen : heute) : undefined;
  // Am Freitag trägt die Mittagszeit bis zum Ende der Freitagszeit den Namen des Freitagsgebets, ihre Uhrzeit bleibt dieselbe
  const woerter = (t: GebetszeitTag) =>
    freitagGilt(t, jetzt, texte.freitag.angabe?.ende)
      ? {
          freitag: true,
          namen: { ...texte.namen, ogle: texte.freitag.name },
          beschreibungen: { ...texte.beschreibungen, ogle: texte.freitag.beschreibung },
        }
      : { freitag: false, namen: texte.namen, beschreibungen: texte.beschreibungen };
  const { freitag, namen, beschreibungen } = woerter(tag);
  const name = naechstes && zeitTag ? woerter(zeitTag).namen[naechstes.gebet] : '–';
  // Steht das nächste Gebet nicht im gezeigten Tag oder erst morgen an, sagt es selbst, welcher Tag gemeint ist
  const naechstesName = naechstes?.morgen
    ? fuelle(texte.naechstesMorgen, { name })
    : naechstes && istMorgen
      ? fuelle(texte.naechstesHeute, { name })
      : name;
  const naechsteZeit = naechstes && zeitTag ? zeitTag[naechstes.gebet] : ZEIT_PLATZHALTER;
  // Zeile, die am Telefon wächst: nur im Tag des nächsten Gebets. Bis zur Hydrierung entscheidet das Licht am <html>
  const naechste = jetzt ? (naechstes?.morgen === istMorgen ? naechstes.gebet : 'keine') : undefined;
  const restText = (ms: number) => restzeitText(ms, { stunden: texte.restStunden, minuten: texte.restMinuten });
  const verbleibt = naechstes ? restText(naechstes.restMs) : '–';
  const tagDanach: GebetszeitTag | undefined = tage[tage.indexOf(tag) + 1];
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

  const waehle = (morgen: boolean) => {
    if (vorschau) beende();
    setWahl({ fuer: lage.schluessel, morgen });
  };
  const tageswort = istMorgen ? texte.tageswahl.morgen : texte.tabs.heute;
  // Aus dem Nachschub (`useGebetstage`) kommen nur Zeiten: Ihr Datum schreibt der Browser
  const ausgeschrieben = (datum: string, jahr?: 'numeric') =>
    new Intl.DateTimeFormat(texte.bogenLocale, { weekday: 'short', day: 'numeric', month: 'long', year: jahr, timeZone: 'UTC' }).format(
      new Date(`${datum}T12:00:00Z`),
    );
  const tagesdatum = (datum: string) => texte.tageswahl.tage[datum] ?? ausgeschrieben(datum);
  const stand = texte.stand ? (
    <span className="inline-flex items-center gap-1.5 text-16 font-bold md:text-20">
      <Info aria-hidden className="size-5 shrink-0" />
      {texte.stand}
    </span>
  ) : null;

  return (
    <>
      {/* Am Telefon: Titel, Tageswahl, der Stern über den sechs Zeiten, dann Stand und Vollbild; der Kopf löst sich dafür auf. Das Licht
          am Stern endet dort mit der Fläche, sonst läge es über der Zeile der Moschee */}
      <div
        data-licht={gezeigt}
        className="licht-folgt relative isolate bg-licht-1 text-licht-text max-md:flex max-md:flex-col max-md:overflow-clip max-md:pt-1 print:bg-transparent"
      >
        <div className="tageslauf-seitenkopf mx-auto flex max-w-(--container-inhalt) flex-wrap items-end justify-between gap-x-10 gap-y-4 px-8 pt-6 max-md:contents xl:flex-nowrap">
          {titel}
          <Tageswahl
            aria={texte.tageswahl.aria}
            // Eine alte Fassung ohne Nachschub nennt den Tag, zu dem ihre Zeiten gehören, statt „Heute“
            heute={
              bekannt
                ? { wort: texte.tabs.heute, datum: tagesdatum(heute.datum) }
                : { wort: ausgeschrieben(heute.datum, 'numeric'), datum: '' }
            }
            morgen={bekannt && morgen ? { wort: texte.tageswahl.morgen, datum: tagesdatum(morgen.datum) } : null}
            istMorgen={istMorgen}
            lebt={blatt.nr > 0}
            onWahl={waehle}
            className="max-md:mx-4 max-md:my-2 lg:ml-auto"
          />
          {/* Am Telefon hält „Jetzt“ über der Daumenleiste an, solange sie die Zeile sonst verdecken würde */}
          <div
            className={klassen(
              'relative max-md:order-2 max-md:mx-4 max-md:mb-4 md:flex-none',
              vorschau && 'max-md:sticky max-md:bottom-[calc(5.5rem+env(safe-area-inset-bottom))] max-md:z-10',
            )}
          >
            <div
              className={klassen(
                'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 md:gap-x-8 xl:flex-col xl:items-end',
                vorschau && 'invisible',
              )}
            >
              {naechste === 'keine' && stand ? <span className="md:hidden">{stand}</span> : null}
              {kopfzeile}
            </div>
            {vorschau ? (
              <div className="absolute inset-0 flex items-center justify-between gap-x-2 md:gap-x-4 xl:inset-auto xl:right-0 xl:bottom-0 xl:flex-col xl:items-end xl:gap-y-2 xl:text-end xl:whitespace-nowrap">
                <p className="flex min-w-0 flex-col text-16 leading-snug max-md:invisible xl:max-w-56 xl:text-20 xl:whitespace-normal">
                  <span className="text-18 font-bold xl:sr-only">{texte.lauf.vorschau}</span>
                  <span className="text-licht-text-2">{zwischen(vorschau.licht, namen, texte.lauf.zwischen)}</span>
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
          zeiten={tag}
          minute={minute}
          namen={namen}
          arabisch={texte.arabisch}
          beschreibungen={beschreibungen}
          muster={muster}
          wende={
            blatt.davor
              ? {
                  nr: blatt.nr,
                  vor: blatt.davor.tag.datum < tag.datum,
                  zeiten: blatt.davor.tag,
                  minute: blatt.davor.minute,
                  ...woerter(blatt.davor.tag),
                  onFertig: () => setBlatt((b) => ({ ...b, davor: null })),
                }
              : undefined
          }
          freitag={
            freitag
              ? (licht, schrift) => <Freitagszeile texte={texte.freitag} licht={licht} bild={freitagBild} schrift={schrift} />
              : undefined
          }
          vorschau={gezeigt}
          offen={offen}
          naechste={naechste}
          lauf={
            bereit ? (
              <Suspense fallback={<Laufband zeiten={tag} />}>
                <Tageslauf
                  zeiten={tag}
                  minute={minuteEcht}
                  davor={davor}
                  namen={namen}
                  texte={texte.lauf}
                  vorschau={gezeigt ?? null}
                  onLicht={zeigeLicht}
                  onEnde={beende}
                  regler={regler}
                />
              </Suspense>
            ) : (
              <Laufband zeiten={tag} />
            )
          }
        >
          {(abbild) => {
            const Feld = abbild ? 'div' : 'section';
            return (
              <Feld
                aria-labelledby={abbild ? undefined : 'gz-naechstes'}
                className="px-5 pb-3 md:px-8 md:pt-6 md:pb-24 lg:px-(--innen) lg:pt-0 lg:pb-0"
              >
                {/* Name, Zeit und Restzeit gehören zu einem Gebet: Bei jedem echten Wechsel blenden sie neu ein (B-10). Der erste
              Wert nach der Hydrierung hängt nichts neu ein, er ersetzt nur die Platzhalter (Z-08, naechstesSchluessel). Am Telefon
              stehen Name und Uhrzeit schon groß in der Zeile darüber, hier nur für Hilfstechnik. */}
                <div
                  key={naechstesSchluessel(wechsel, gewechselt)}
                  className={klassen(
                    '@container relative flex min-w-0 max-md:flex-wrap max-md:items-baseline max-md:justify-between max-md:gap-x-1 md:max-w-[34rem] md:flex-col md:gap-4 lg:max-w-none',
                    gewechselt && !abbild && 'blendet-ein',
                  )}
                  style={gewechselt ? ({ '--dauer': 'var(--dauer-wechsel)' } as CSSProperties) : undefined}
                >
                  {/* Auf schmalen Telefonen stehen Name, Restzeit und Stand von Anfang an untereinander, sonst rückten beim ersten Rechnen alle Zeiten */}
                  <h2
                    id={abbild ? undefined : 'gz-naechstes'}
                    className="naechstes-echt flex flex-col items-start gap-1 max-md:@max-[21.5rem]:w-full"
                  >
                    <span className="font-text text-16 font-bold tracking-normal text-licht-text-2 md:text-20">{texte.naechstesTag}</span>{' '}
                    <span className="block text-display-2 leading-none font-bold max-md:sr-only">{naechstesName}</span>
                  </h2>
                  {/* Z-08: Das Feld ist schon im statischen HTML so breit wie jede Uhrzeit (Muster in tabellarischen Ziffern);
                Platzhalter und Zeit wechseln nur den Text des inneren Elements – kein Layoutsprung, kein neues Element. */}
                  <p className="naechstes-echt my-2 uhr-mass max-md:sr-only wand:text-[min(36.4cqi,30svh)]">
                    <span data-muster={ZEIT_BREITE} className="breite-nach-muster">
                      <span>{naechsteZeit}</span>
                    </span>
                  </p>
                  <p className="flex gap-x-6 gap-y-1 max-md:contents md:flex-col md:items-baseline xl:flex-row xl:justify-between">
                    <span className="naechstes-echt zeit text-18 leading-tight md:text-30 max-md:@max-[21.5rem]:w-full">
                      {fuelle(texte.verbleibt, { zeit: verbleibt })}
                    </span>
                    {stand}
                  </p>
                  {gezeigt ? (
                    <Vorschautafel
                      stern={stern}
                      zeiten={tag}
                      imsak={
                        tagDanach && {
                          zeit: tagDanach.imsak,
                          name: istMorgen ? namen.imsak : fuelle(texte.naechstesMorgen, { name: namen.imsak }),
                        }
                      }
                      namen={namen}
                      licht={gezeigt}
                      wort={texte.lauf.vorschau}
                      verbleibt={(minuten) => fuelle(texte.verbleibt, { zeit: restText(minuten * 60_000) })}
                    />
                  ) : null}
                </div>
              </Feld>
            );
          }}
        </Tagesbahnen>
      </div>
      {unterZeiten ? <div className="mx-auto max-w-(--container-inhalt) px-4 md:px-8 lg:pt-4">{unterZeiten}</div> : null}
      {/* Das neue Feld gleitet seitlich herein (`reiterfeld`); ohne Rand davor schöbe es die Seite am Telefon kurz auf */}
      <div className="overflow-x-clip">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-12 px-4 pt-6 pb-abschnitt-klein md:px-8 md:pt-abschnitt-klein">
          <GebetszeitenTabs
            ansichtAria={texte.ansichtAria}
            labels={texte.tabs}
            tag={heute.datum}
            panels={{
              heute: (
                <div className="grid items-stretch gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)]">
                  {/* Am Telefon stehen die sechs Zeiten schon in den Tagesbahnen; die Liste bleibt dort für Hilfstechnik */}
                  <div className="flex min-w-0 flex-col gap-4 max-md:sr-only">
                    <p className="font-display text-30 leading-tight">
                      <strong>{tageswort}</strong> · {tagesdatum(tag.datum)}
                    </p>
                    {stand}
                    <Tagestafel
                      tag={tag}
                      naechstes={naechstes?.morgen === istMorgen ? naechstes.gebet : null}
                      jetzt={jetzt}
                      texte={{ ...texte, namen, beschreibungen, listeHeute: istMorgen ? texte.tageswahl.liste : texte.listeHeute }}
                      gewechselt={gewechselt}
                    />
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
 * Die sechs Tageszeiten des gezeigten Tages als große Zeilen (Reiter „Heute“): vorn die Uhrzeit, ihre Strichstärke zeigt die Nähe. Das nächste
 * Gebet liegt als Band im Licht seiner Zeit und trägt die Kennung, Vergangenes ist licht mit Häkchen. Zwischen md und lg sind
 * die Zeilen selbst die Tagesbahnen: Jede liegt im Licht ihrer Zeit und erlischt, wenn sie vorbei ist. Am Telefon hört die Liste
 * nur die Hilfstechnik (`sr-only`), dort steht sie in Tinte auf Papier. Die Hervorhebung wandert nur nach einem echten Wechsel
 * (`gewechselt`), beim ersten Setzen sofort.
 */
function Tagestafel({
  tag,
  naechstes,
  jetzt,
  texte,
  gewechselt,
}: {
  tag: GebetszeitTag;
  /** Das nächste Gebet, wenn es an diesem Tag liegt */
  naechstes: Gebet | null;
  jetzt: Date | null;
  texte: GebetszeitenSeiteTexte;
  gewechselt: boolean;
}) {
  return (
    <ul aria-label={texte.listeHeute} className="border-tinte lg:border-b-2">
      {GEBETE.map((g) => {
        const ist = naechstes === g;
        const bis = jetzt ? (zeitpunkt(tag.datum, tag[g]).getTime() - jetzt.getTime()) / 60_000 : null;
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
              {tag[g]}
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
