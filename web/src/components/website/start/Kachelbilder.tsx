import '@/app/gestaltung/kacheln.css';
import { getTranslations } from 'next-intl/server';
import { cacheLife, cacheTag } from 'next/cache';
import type { CSSProperties } from 'react';
import { Klassending, Klassenfluegel } from '@/components/website/korankurse/Klassenbild';
import { Leseband } from '@/components/website/start/Leseband';
import { textMitSprache } from '@/components/website/Text';
import { mitStrich } from '@/components/website/umbruch';
import { lichtabschnitte } from '@/components/website/veranstaltungen/wochenachse';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { TAG } from '@/lib/cache/tags';
import glyphenDaten from '@/lib/elifbe/glyphen.json';
import { schreibweg } from '@/lib/elifbe/zuege';
import { minutenAus } from '@/lib/gebetszeiten/bogen';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import type { Gebet } from '@/lib/gebetszeiten/typen';
import { uhrzeit } from '@/lib/i18n/format';
import { KLASSEN } from '@/lib/lernen/schueler';
import { stern } from '@/lib/ornament/stern';
import { cn } from '@/lib/utils';
import { ladeGebetszeitenAbHeute } from '@/server/queries/gebetszeiten';
import { ladeQuranStand } from '@/server/queries/quran';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';

/**
 * Gegenstände der sieben Kacheln „Was Sie hier finden“ (Welle 13, ADR 0055): Jede zeigt, was dahinter liegt – mit den Daten von
 * heute, wo es welche gibt. Alles vom Server, ohne Programm im Browser; Maße und Bewegung in `gestaltung/kacheln.css`.
 */

/** Koran: seine 114 Suren als Pfeiler wie im Kopf von `/quran` (Höhe nach Verszahl, Farbe nach Offenbarungsort, von rechts). */
export async function SurenPfeiler() {
  const { suren } = await ladeQuranStand();
  if (!suren.length) return null;
  const laengste = Math.max(...suren.map((s) => s.verseAnzahl));
  const balken = (medina: boolean) =>
    suren
      .filter((s) => (s.ort === 'medeni') === medina)
      .map((s) => {
        const h = Math.max(5, Math.round(Math.sqrt(s.verseAnzahl / laengste) * 100));
        return `M${(suren.length - s.nr) * 10 + 1.5} 100v-${h}h7v${h}z`;
      })
      .join('');
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${suren.length * 10} 100`} preserveAspectRatio="none" className="kachel-pfeiler">
      <path d={balken(false)} className="fill-gold" />
      <path d={balken(true)} className="fill-minze" />
    </svg>
  );
}

/** Koran: Wer schon liest, findet hier sein Lesebändchen und den Weg zurück an die Stelle. */
export async function KoranLeseband({ sprache }: { sprache: Locale }) {
  const [{ suren }, t] = await Promise.all([ladeQuranStand(), getTranslations('quranSeite.uebersicht')]);
  if (!suren.length) return null;
  return (
    <Leseband
      namen={suren.map((s) => s.umschrift)}
      pfadSure={pfadFuer({ pathname: '/quran/[sure]', params: { sure: '__s__' } }, sprache)}
      pfadCuz={pfadFuer({ pathname: '/quran/cuz/[nr]', params: { nr: '__n__' } }, sprache)}
      texte={{
        titel: t('weiterlesenTitel'),
        stelle: t.raw('weiterlesenStelle') as string,
        stelleCuz: t.raw('weiterlesenCuz') as string,
      }}
      band={
        <span aria-hidden className="kachel-band">
          <svg viewBox="0 0 36 72">
            <path d="M0 0H36V72L18 54 0 72Z" className="fill-gold" />
            <path d="M3.5 0V63M32.5 0V63" fill="none" strokeWidth="1.6" strokeDasharray="5 4" className="stroke-gold-tief" />
            <path d="M0 14H36M0 19H36" strokeWidth="1.6" className="stroke-gold-tief" />
            <path d={stern(8, 9.5, 7)} transform="translate(18 35)" className="fill-gruen-950" />
          </svg>
        </span>
      }
    />
  );
}

/** Nach welcher Tageszeit (`data-licht`) steht welches Gebet als nächstes an? Der Sonnenaufgang zählt nicht als Gebet. */
const NACH: Record<Gebet, Gebet> = {
  imsak: 'ogle',
  gunes: 'ogle',
  ogle: 'ikindi',
  ikindi: 'aksam',
  aksam: 'yatsi',
  yatsi: 'imsak',
};

/**
 * Zeiten für die Kachel, alle aus dem Fenster der Gebetszeiten (K-08). Nach Yatsı zählt das nächste İmsak: vor Mitternacht das von
 * morgen, danach das von heute. Stündlich erneuert wie `heuteBerlin`.
 */
async function ladeKachelzeiten() {
  'use cache';
  cacheLife('hours');
  cacheTag(TAG.gebetszeiten);
  const { tage } = await ladeGebetszeitenAbHeute();
  const jetzt = new Date();
  const i = tage.findIndex((d) => d.datum === berlinerDatum(jetzt));
  const heute = tage[i];
  if (!heute) return null;
  const nacht = minutenAus(uhrzeitBerlin(jetzt)) < minutenAus(heute.imsak) ? heute : (tage[i + 1] ?? heute);
  return { heute, imsak: nacht.imsak };
}

/**
 * Gebetszeiten: die Uhrzeit des nächsten Gebets und der Tag als Streifen von 0 bis 24 Uhr. Welche der sechs Zeiten dasteht und
 * welches Licht leuchtet, wählt CSS nach `data-licht` am <html> (gesetzt vor dem ersten Zeichnen, gehalten von der Leiste).
 */
export async function NaechsteZeit() {
  const [zeiten, tl] = await Promise.all([ladeKachelzeiten(), getTranslations('leiste')]);
  if (!zeiten) return null;
  const { heute, imsak } = zeiten;
  return (
    <>
      <div className="kachel-zeiten">
        {(Object.keys(NACH) as Gebet[]).map((licht) => (
          <p key={licht} data-nach={licht}>
            <span className="text-18 leading-snug">{tl('naechstes')}</span>
            <span className="flex flex-wrap items-baseline gap-x-3">
              <span className="zeit text-48 leading-none font-bold md:text-anzeige-64 md:leading-none">
                {licht === 'yatsi' ? imsak : heute[NACH[licht]]}
              </span>
              <span className="text-24 leading-none font-bold">{tl(NACH[licht])}</span>
            </span>
          </p>
        ))}
      </div>
      <span aria-hidden className="kachel-tag">
        {lichtabschnitte(heute).map((a) => (
          <span key={a.von} data-licht={a.licht} style={{ flexGrow: a.bis - a.von }}>
            <span className="buehne-himmel" />
            <span className="kachel-tagstern sternform" />
          </span>
        ))}
      </span>
    </>
  );
}

/** Veranstaltungen: der nächste Termin als Blatt des Abreißkalenders. */
export async function NaechsterTerminBlatt({ sprache }: { sprache: Locale }) {
  const [liste, t] = await Promise.all([ladeVeranstaltungen(), getTranslations('wochenband')]);
  const v = liste.find((x) => !x.vergangen);
  if (!v) return null;
  const beginn = new Date(v.beginn);
  const teil = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat({ de: 'de-DE', tr: 'tr-TR', en: 'en-GB' }[sprache], { timeZone: 'Europe/Berlin', ...o }).format(beginn);
  const titel = textMitSprache(v.titel, sprache, { platzhalter: true });
  return (
    <div className="kachel-termin">
      <p className="kachel-blatt" data-taglicht="">
        <span className="bg-gold px-2 py-1 text-16 leading-snug font-bold text-tinte">{teil({ weekday: 'long' })}</span>
        <span className="zeit text-anzeige-64 leading-none font-bold md:text-anzeige-96 md:leading-none">{teil({ day: 'numeric' })}</span>
        <span className="pb-2 text-16 leading-none font-bold">{teil({ month: 'long' })}</span>
      </p>
      <p className="flex min-w-0 flex-[1_1_8rem] flex-col gap-1">
        <span className="zeit text-24 leading-none">{v.ganztaegig ? t('ganztaegig') : uhrzeit(beginn, sprache)}</span>
        <span lang={titel.lang} className="line-clamp-3 text-20 leading-tight font-bold wrap-anywhere hyphens-auto">
          {mitStrich(titel.text)}
        </span>
      </p>
    </div>
  );
}

/** Unterricht: die drei Klassentüren von `/bildung/korankurse` im Kleinen. Beim Hereinrollen gehen sie nacheinander auf. */
export async function Klassentuerchen() {
  const t = await getTranslations('korankurse.platte.schild');
  return (
    <div aria-hidden className="kachel-klassen">
      {KLASSEN.map((klasse, i) => (
        <span key={klasse} data-klasse={klasse} data-taglicht="" className="kachel-klasse" style={{ '--i': i } as CSSProperties}>
          <span className="kachel-klasse-schild">{t(klasse)}</span>
          <span className="kachel-klasse-raum">
            <Klassending klasse={klasse} />
            <Klassenfluegel klasse={klasse} klein />
          </span>
        </span>
      ))}
    </div>
  );
}

const NISCHE = 'M0 150V40H8V32H16V24H24V16H34V8H56V16H66V24H74V32H82V40H90V150Z';
const FELD = 'M6 150V46H14V38H22V30H30V22H40V14H50V22H60V30H68V38H76V46H84V150Z';
/** Öllampe in der Nische, um (45, 0) an der Kette */
const AMPEL = 'M45 14V40M45 40 34 56M45 40 56 56';
const GEFAESS = 'M32 55H58L53 66C63 71 63 83 51 89H39C27 83 27 71 37 66ZM39 89H51L55 95H35Z';

/** Mitglied werden: der Reihenteppich von `/mitglied-werden` – in einer Nische brennt die Lampe, der Platz ist frei. */
export function FreierPlatz() {
  const felder = ['fill-zypresse', 'fill-gruen-950', 'fill-salbei', 'fill-gruen-950', null, 'fill-zypresse', 'fill-gruen-950'];
  return (
    <svg aria-hidden="true" viewBox="0 0 690 150" preserveAspectRatio="xMidYMin slice" className="kachel-saf">
      <path d="M0 0H690V150H0Z" className="fill-koralle" />
      <path d="M0 3H690" strokeWidth="6" className="stroke-gold" />
      {felder.map((feld, i) => (
        <g key={i} transform={`translate(${12 + i * 96} 8)`}>
          <path d={NISCHE} className="fill-gold" />
          <path d={FELD} className={feld ?? 'fill-lampe'} />
          {feld ? null : <circle cx="45" cy="77" r="30" className="kachel-saf-schein" />}
          <path d={AMPEL} fill="none" strokeWidth="2" className={feld ? 'stroke-gold' : 'stroke-koralle'} />
          <path d={GEFAESS} className={feld ? 'fill-gold' : 'fill-koralle'} />
          {feld ? null : <path d={stern(8, 9, 6.6)} transform="translate(45 77)" className="fill-lampe" />}
        </g>
      ))}
    </svg>
  );
}

const KARTEN = [
  { ziel: 'de', zeichen: 'ß', glasur: 'bg-koralle' },
  { ziel: 'tr', zeichen: 'ğ', glasur: 'bg-zypresse' },
  { ziel: 'ar', zeichen: 'ض', glasur: 'bg-salbei' },
] as const;

/** Lern-App: drei Lernkarten mit dem Buchstaben jeder Kurssprache, dieselben Glasuren wie in der Kurswahl. */
export function Lernkarten() {
  return (
    <span aria-hidden className="kachel-karten">
      {KARTEN.map(({ ziel, zeichen, glasur }) => (
        <span key={ziel} lang={ziel} className={cn(glasur, ziel === 'ar' ? 'font-arabic' : 'font-display')}>
          {zeichen}
        </span>
      ))}
    </span>
  );
}

const GLYPHEN = glyphenDaten.glyphen as Record<string, { rumpf: string; punkte: string[] }>;
/** So weit ist das Te geschrieben; hier und am Ende des Zuges steht die Feder (Schrifteinheiten, `zuege.ts`) */
const GESCHRIEBEN = 0.62;
const FEDER = { hier: [330, -46], ende: [144, -316] } as const;

/** Elifbe: Elif, Be und Te in einer Zeile – das Te entsteht gerade unter dem Schilfrohr. */
export function Schreibzeile() {
  const zug = schreibweg({ slug: 'te', familie: 'be' }).zuege[0]!;
  const te = GLYPHEN.te!;
  const be = GLYPHEN.be!;
  return (
    <svg aria-hidden="true" viewBox="-60 -760 2330 1060" className="kachel-schreibzeile">
      <defs>
        <mask id="kachel-te" maskUnits="userSpaceOnUse" x="-20" y="-520" width="960" height="800">
          <path
            d={zug.d}
            pathLength={1}
            fill="none"
            strokeWidth={zug.breite}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="kachel-zug stroke-weiss"
            style={{ '--offen': 1 - GESCHRIEBEN } as CSSProperties}
          />
        </mask>
      </defs>
      <path d="M-60 0H2270" strokeWidth="8" strokeDasharray="26 20" className="stroke-minze opacity-70" />
      <path d={GLYPHEN.elif!.rumpf} transform="translate(2040 0)" className="fill-weiss" />
      <g transform="translate(1090 0)" className="fill-weiss">
        <path d={be.rumpf} />
        {be.punkte.map((d) => (
          <path key={d.slice(0, 12)} d={d} />
        ))}
      </g>
      <g className="fill-weiss/25">
        <path d={te.rumpf} />
        {te.punkte.map((d) => (
          <path key={d.slice(0, 12)} d={d} />
        ))}
      </g>
      <path d={te.rumpf} mask="url(#kachel-te)" className="fill-gold" />
      <g
        className="kachel-feder"
        style={{ '--dx': `${FEDER.ende[0] - FEDER.hier[0]}px`, '--dy': `${FEDER.ende[1] - FEDER.hier[1]}px` } as CSSProperties}
      >
        <g transform={`translate(${FEDER.hier[0]} ${FEDER.hier[1]}) rotate(32)`}>
          <path d="M-14 0 -46 -150V-790L46 -820V-150L22 0Z" className="fill-koralle" />
          <path d="M-14 0-46-150H46L22 0Z" className="fill-lampe" />
          <path d="M2 0V-92" strokeWidth="8" className="stroke-tinte" />
          <path d="M-46-560H46M-46-330H46" strokeWidth="14" className="stroke-gold" />
        </g>
      </g>
    </svg>
  );
}
