import '@/app/gestaltung/tageslauf.css';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { Locale } from '@/i18n/routing';
import { jahresflaeche, jahreskurven, jahresminuten, tagNach, wendetage } from '@/lib/gebetszeiten/jahr';
import { GEBETE, type Gebet } from '@/lib/gebetszeiten/typen';
import { ladeGebetszeitenJahr } from '@/server/queries/gebetszeiten';
import type { FreitagspauseTexte } from './freitagspause-texte';
import { JahresreglerBeiSicht } from './JahresreglerBeiSicht';

const LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

/** Glasur je Zeitraum, aus dem Himmel dieser Zeit (`data-licht`) */
export const GLASUR: Record<Gebet, string> = {
  imsak: 'fill-[#014553]',
  gunes: 'fill-licht-1',
  ogle: 'fill-licht-1',
  ikindi: 'fill-licht-2',
  aksam: 'fill-licht-2',
  yatsi: 'fill-licht-1',
};

/**
 * Das Jahr als ein Bild (ADR 0055): 365 Spalten, oben und unten Mitternacht, jede Gebetszeit eine Glasur. Man sieht, wie
 * der Tag im Sommer wächst, wo die Uhr umgestellt wird und wann der Ramadan liegt. Der Server zeichnet die Flächen, der
 * Regler liest jeden Tag vor.
 */
export async function Jahresbild({
  freitagszeit,
}: {
  /** gepflegter Beginn des Freitagsgebets in Minuten, sonst null */
  freitagszeit: number | null;
}) {
  const sprache = (await getLocale()) as Locale;
  const [t, tg, tl, jahr] = await Promise.all([
    getTranslations('gebetszeiten.jahr'),
    getTranslations('gebetszeiten'),
    getTranslations('leiste'),
    ladeGebetszeitenJahr(),
  ]);
  // Rohe Vorlagen: Zahlen und Uhrzeiten setzt der Browser ein (ohne next-intl)
  const { marke, text, satzFest, hinweisFest, ...pausentexte } = (
    (await getMessages()) as unknown as {
      gebetszeiten: { freitagspause: FreitagspauseTexte & { marke: string; text: string; satzFest: string; hinweisFest: string } };
    }
  ).gebetszeiten.freitagspause;
  const kurven = jahreskurven(jahr.tage);
  const minuten = jahresminuten(kurven);
  const n = kurven.tage;
  const monat = new Intl.DateTimeFormat(LOCALE[sprache], { month: 'short', timeZone: 'UTC' });
  const monate = Array.from({ length: n }, (_, i) => tagNach(kurven.von, i)).flatMap((d, i) =>
    d.endsWith('-01') ? [{ i, name: monat.format(new Date(`${d}T00:00:00Z`)) }] : [],
  );
  const ramadan = jahr.ramadan;
  const { kurz, lang } = wendetage(minuten);
  return (
    <section aria-labelledby="gz-jahr" className="group/jahr bg-gruen-950 text-weiss print:hidden">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-6 px-4 py-abschnitt-klein md:gap-10 md:px-8 md:py-abschnitt">
        <Abschnittskopf
          id="gz-jahr"
          titel={t('titel')}
          text={
            // Beide Sätze liegen im selben Feld: Beim Tausch springt nichts
            <span className="grid *:[grid-area:1/1]">
              <span className="group-has-[.freitag-bild]/jahr:invisible">{t('text')}</span>
              <span className="invisible group-has-[.freitag-bild]/jahr:visible">{text}</span>
            </span>
          }
          ton="dunkel"
        />
        <JahresreglerBeiSicht
          kurven={kurven}
          heute={jahr.heute}
          sprache={LOCALE[sprache]}
          namen={Object.fromEntries(GEBETE.map((g) => [g, tl(g)])) as Record<Gebet, string>}
          marken={[
            { tag: jahr.heute, name: t('heute') },
            { tag: kurz, name: t('kurz') },
            { tag: lang, name: t('lang') },
            ...(ramadan ? [{ tag: ramadan[0], name: t('ramadan') }] : []),
          ]}
          stand={jahr.vorlaeufig ? tg('berechnetVorlaeufig') : null}
          texte={{ regler: t('regler'), marken: t('marken'), dauer: t.raw('dauer') as string }}
          freitag={{
            marke,
            fest: freitagszeit,
            texte: freitagszeit === null ? pausentexte : { ...pausentexte, satz: satzFest, hinweis: hinweisFest },
          }}
          stunden={
            <>
              {[0, 6, 12, 18, 24].map((h) => (
                <span key={h} className="absolute right-0 -translate-y-1/2" style={{ top: `${(h / 24) * 100}%` }}>
                  {h}
                </span>
              ))}
            </>
          }
          monate={
            <>
              {monate.map(({ i, name }, k) => (
                <span key={i} className={`absolute top-0 pl-1.5 ${k % 2 ? 'max-md:hidden' : ''}`} style={{ left: `${(i / n) * 100}%` }}>
                  {name}
                </span>
              ))}
            </>
          }
        >
          {/* Der Himmel des Jahres wandert hinter dem Gitter an seinen Platz; oben und unten ist Nacht, also reißt nichts auf */}
          <span aria-hidden data-licht="yatsi" className="absolute inset-0 bg-licht-1" />
          <svg
            viewBox={`0 0 ${n} 1440`}
            preserveAspectRatio="none"
            aria-hidden="true"
            className="gz-jahreshimmel absolute inset-0 size-full"
          >
            <rect data-licht="yatsi" width={n} height="1440" className="fill-licht-1" />
            {GEBETE.map((g) => (
              <path
                key={g}
                data-licht={g}
                d={jahresflaeche(minuten[g])}
                className={`${GLASUR[g]} stroke-papier`}
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {monate.map(({ i }) =>
              i ? <path key={i} d={`M${i} 0V1440`} className="stroke-papier/25" strokeWidth={1} vectorEffect="non-scaling-stroke" /> : null,
            )}
            {ramadan ? (
              <path d={`M${ramadan[0]} 1424H${ramadan[1] + 1}`} className="stroke-gold" strokeWidth={8} vectorEffect="non-scaling-stroke" />
            ) : null}
          </svg>
          <Gitter art="acht" winkel={67.5} groesse={57} strich={1} className="absolute inset-0 size-full text-papier/20" />
        </JahresreglerBeiSicht>
      </div>
    </section>
  );
}
