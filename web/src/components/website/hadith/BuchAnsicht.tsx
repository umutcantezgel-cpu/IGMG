import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { ERSTER_TAB } from '@/components/website/erster-tab';
import { morphStil } from '@/components/website/morph';
import { NachOben } from '@/components/website/NachOben';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { PrayerTimesBarKompakt } from '@/components/website/PrayerTimesBarKompakt';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { buchTeilZiel } from '@/lib/hadith/anzeige';
import { text } from '@/lib/i18n/inhalt';
import { ladeHadithUebersicht, type HadithBuch } from '@/server/queries/hadith';
import { hadithAbschnitte, type HadithAbschnitt } from './abschnitte';
import { BuchBlaettern } from './BuchBlaettern';
import { BuchDeckel } from './BuchDeckel';
import { BuecherregalKlein } from './Buecherregal';
import { einbaende, einbandStil } from './einband';
import { HadithListe } from './HadithListe';
import { LesestelleMerken } from './LesestelleMerken';
import { QuellenZeile } from './QuellenZeile';
import { TeilNavigation } from './TeilNavigation';

/**
 * Buchseite und Teilseiten von Sahih al-Bukhari (AUFTRAG 3.3): Kopf als Buchdeckel in der Farbe des Rückens
 * (`BuchDeckel`, Morph-Ziel aus dem Regal), darunter der Platz des Buchs im Regal und die Hadithe dieses Teils in der Reihenfolge der Quelle. Ab lg begleitet eine mitlaufende Spalte
 * den Lesetext (Umfang, Nummernbereich, Teile, Quelle); bis lg steht unter dem Kopf eine kompakte Leiste mit
 * Umfang, Nummern und dem Weg weiter, die Spalte folgt der Liste (H-2). Auf langen Strecken führt „Nach oben“ zurück, am Ende
 * steht das nächste Buch groß über die ganze Breite.
 * Lange Bücher stehen in Teilen zu je 100 Hadithen, Teil 1 ist die Buchseite. Sichtabnahme Runde 2: Die Gebetsleiste
 * steht als eine Zeile (X-8); die Liste ist in Abschnitte zu je 10 gegliedert, die Sprungleiste führt zu ihnen – bis lg
 * in der kompakten Leiste unter dem Kopf, ab lg in der mitlaufenden Spalte (H-6). Runde 3 (HB-8): Bis lg folgt der Liste
 * mehr Abstand (mit dem Rasterabstand 88 px) als „Nach oben“ unten einnimmt (64 px, ab md 80 px) – das Ende der Liste
 * lässt sich frei lesen. Den ersten Tab übernimmt wie im Koran-Leser ein kleines Inline-Skript (`ERSTER_TAB`, Z-08).
 */
export async function BuchAnsicht({ daten }: { daten: HadithBuch }) {
  const sprache = (await getLocale()) as Locale;
  const [t, th, { buecher }] = await Promise.all([getTranslations('hadith.buch'), getTranslations('hadith'), ladeHadithUebersicht()]);
  const { buch: b, hadithe, teil, teile } = daten;
  const name = text(daten.sammlung.name, sprache) || th('bukhari.titel');
  const kennung = t('kennung', { nr: b.nr });
  const mitTeilen = teile > 1;
  const ziel = buchTeilZiel(b.nr, teil);
  const abschnitte = hadithAbschnitte(hadithe.map((h) => h.nummer));
  const einband = einbaende(buecher)[buecher.findIndex((x) => x.nr === b.nr)];
  const sprung = abschnitte.length ? (
    <Sprungleiste abschnitte={abschnitte} titel={t('sprungTitel')} linkText={(a) => t('abschnitt', { von: a.von, bis: a.bis })} />
  ) : null;
  // Weg weiter für die kompakte Leiste: erst der nächste Teil dieses Buchs, sonst das nächste Buch
  const weiter =
    teil < teile
      ? { href: buchTeilZiel(b.nr, teil + 1), text: t('weiter', { teil: teil + 1 }) }
      : daten.naechstes
        ? { href: { pathname: '/hadith/bukhari/[buch]' as const, params: { buch: String(daten.naechstes.nr) } }, text: t('naechstes') }
        : null;
  return (
    <Seitenrahmen
      bereich="islam"
      seite="hadith"
      sprachZiel={ziel}
      leiste={<PrayerTimesBarKompakt />}
      weiter={!daten.naechstes}
      pfad={[
        { label: th('breadcrumb'), ziel: '/hadith' },
        { label: name, ziel: '/hadith/bukhari' },
        ...(teil > 1 ? [{ label: kennung, ziel: buchTeilZiel(b.nr, 1) }, { label: t('teil', { teil }) }] : [{ label: kennung }]),
      ]}
    >
      {/* Festes Skript ohne Nutzereingaben: erster Tab ohne Dokumentsuche durch die Karten mit content-visibility (Z-08) */}
      <script dangerouslySetInnerHTML={{ __html: ERSTER_TAB }} />
      <BuchDeckel
        einband={einband}
        nr={b.nr}
        oben={
          <Link
            href="/hadith/bukhari"
            className="inline-flex min-h-12 items-center gap-2 self-start text-18 font-bold text-current underline decoration-2 underline-offset-6 outline-current hover:text-current"
          >
            <ArrowLeft aria-hidden className="size-5" />
            {t('zurueck')}
          </Link>
        }
        kennung={`${name} · ${mitTeilen ? t('teilKennung', { nr: b.nr, teil, teile }) : kennung}`}
        titelHinweis={t('titelHinweis')}
        titel={b.titelEn}
        titelStil={morphStil(`hb-${b.nr}-titel`, 'text')}
        zeichenStil={morphStil(`hb-${b.nr}-bild`)}
        untertitel={
          mitTeilen
            ? `${t('untertitelKurz', { anzahl: b.anzahl })} ${t('teilHinweis', { teile })}`
            : t('untertitelKurz', { anzahl: b.anzahl })
        }
      />
      <BuecherregalKlein buecher={buecher} nr={b.nr} className="h-14 w-full border-b-8 border-gold bg-gruen-950 pt-3 md:h-20" />
      <div className="mx-auto grid max-w-(--container-inhalt) items-start gap-10 px-4 pt-6 pb-abschnitt md:px-8 md:pt-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-20">
        <div className="flex min-w-0 flex-col gap-10 max-lg:pb-28">
          {/* Bis lg: Umfang, Nummern und der Weg weiter gleich unter dem Kopf (die Spalte folgt erst nach der Liste) */}
          {hadithe.length ? (
            <div className="flex flex-col gap-4 lg:hidden">
              <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-2 rounded-md bg-zypresse py-1 ps-4 pe-1 text-weiss">
                <p className="text-18">
                  <span className="font-bold">{th('bukhari.anzahl', { anzahl: b.anzahl })}</span>
                  <span aria-hidden>{' · '}</span>
                  <span className="tabular-nums">
                    {t('leisteNummern', { von: hadithe[0].nummer, bis: hadithe.at(-1)?.nummer ?? hadithe[0].nummer })}
                  </span>
                </p>
                {weiter ? (
                  <Link
                    href={weiter.href}
                    className="ms-auto inline-flex min-h-12 druck items-center gap-2 rounded-pill px-3 text-18 font-bold whitespace-nowrap text-weiss no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-gruen-700"
                  >
                    {weiter.text}
                    <ArrowRight aria-hidden className="size-5" />
                  </Link>
                ) : null}
              </div>
              {sprung}
            </div>
          ) : null}
          {hadithe.length ? (
            <HadithListe
              hadithe={hadithe}
              sammlungName={name}
              beschriftung={mitTeilen ? t('listeTeil', { nr: b.nr, teil }) : t('liste', { nr: b.nr })}
              gegliedert
            />
          ) : null}
          <LesestelleMerken buch={b.nr} teil={teil} />
          {teil < teile ? (
            <Link
              href={buchTeilZiel(b.nr, teil + 1)}
              rel="next"
              className="inline-flex min-h-12 druck items-center gap-2 self-end rounded-pill bg-gruen-950 px-7 py-3 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
            >
              {t('weiter', { teil: teil + 1 })}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          ) : null}
        </div>
        {/* Begleitspalte: ab lg mitlaufend neben dem Lesetext, auf dem Telefon nach der Liste */}
        <aside aria-label={t('dieserBand')} className="flex min-w-0 flex-col gap-8 lg:sticky lg:top-8">
          {hadithe.length ? (
            <dl
              data-taglicht
              className="deckel-schild grid grid-cols-[auto_1fr] items-baseline gap-x-6 gap-y-3 p-8"
              style={einbandStil(einband)}
            >
              <dt className="text-18">{t('umfang')}</dt>
              <dd className="zeit text-24">{th('bukhari.anzahl', { anzahl: b.anzahl })}</dd>
              <dt className="text-18">{t('nummern')}</dt>
              <dd className="zeit text-24">
                {hadithe[0].nummer}–{hadithe.at(-1)?.nummer}
              </dd>
            </dl>
          ) : null}
          {sprung ? <div className="max-lg:hidden">{sprung}</div> : null}
          <TeilNavigation buchNr={b.nr} teil={teil} teile={teile} anzahl={b.anzahl} />
          <QuellenZeile />
        </aside>
      </div>
      <BuchBlaettern vorher={daten.vorher} naechstes={daten.naechstes} />
      <NachOben text={t('nachOben')} />
    </Seitenrahmen>
  );
}

/**
 * Sprungleiste zu den Abschnitten der Liste (H-6): ein Link je Abschnitt mit dem Nummernbereich, ohne JavaScript ein
 * Sprung zum Anker `#ab-<nummer>`. Kurze Bereiche („48–58“) stehen zu fünft in einer Zeile, längere zu dritt – so bricht
 * keine Beschriftung um und die Leiste wird nie zum Wischstreifen. Ziele 48 px hoch (K-009).
 */
function Sprungleiste({
  abschnitte,
  titel,
  linkText,
}: {
  abschnitte: HadithAbschnitt[];
  titel: string;
  linkText: (a: HadithAbschnitt) => string;
}) {
  const kurz = abschnitte.every((a) => `${a.von}–${a.bis}`.length <= 5);
  return (
    <nav aria-label={titel} className="@container flex flex-col gap-2">
      <h2 className="text-20 leading-snug font-bold">{titel}</h2>
      {/* Fünf Pillen erst ab 20rem Breite (Container): darunter und in schmalen Spalten (lg 1024–1130 px) drei – nie zweizeilig */}
      <ul className={kurz ? 'grid grid-cols-3 gap-2 @xs:grid-cols-5' : 'grid grid-cols-3 gap-2'}>
        {abschnitte.map((a) => (
          <li key={a.anker} className="flex">
            <a
              href={`#${a.anker}`}
              aria-label={linkText(a)}
              className="inline-flex min-h-12 w-full druck items-center justify-center rounded-pill bg-sand px-1 text-16 font-bold whitespace-nowrap text-tinte tabular-nums no-underline transition duration-(--dauer-rueckmeldung) hover:bg-zypresse hover:text-weiss"
            >
              {a.von}–{a.bis}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
