import '@/app/gestaltung/themen.css';
import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { pfadFuer, type Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { Gegenstand } from '../weiter/Gegenstand';
import type { Tuerziel } from '../weiter/ziele';
import { EntwurfMarke } from './EntwurfMarke';

type Brett = { id: string; ding: Tuerziel['ding']; name: string; satz: string; href: string; lernApp?: boolean; marke?: string };

const NAME =
  'text-24 leading-tight font-bold text-balance text-tinte no-underline after:absolute after:inset-0 hover:text-tinte md:text-36';

/**
 * „Zum Lesen und Üben“ (Welle 25): was auf der Website schon zum Lesen und Mitmachen da ist, je Seite ein Brett mit ihrem Ding. Namen und
 * Sätze kommen aus dem Menü und von den Seiten selbst. Der Wissenskurs steht nur da, solange die Lern-App an ist, und trägt „Entwurf“,
 * solange die Gelehrten der Gemeinde noch prüfen (`lernapp_wissen_vorschau`). Server-Komponente ohne Client-Code.
 */
export async function LesenUndUeben() {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, tl, tf, lernApp, vorschau] = await Promise.all([
    getTranslations('wissen'),
    getTranslations('kopf'),
    getTranslations('lernen.lernApp'),
    getTranslations('koffer'),
    funktionAn('lernapp'),
    funktionAn('lernapp_wissen_vorschau'),
  ]);
  const seite = (ziel: Ziel) => pfadFuer(ziel, sprache);
  const bretter: Brett[] = [
    { id: 'quran', ding: 'buch', name: tk('quran'), satz: tk('bQuran'), href: seite('/quran') },
    { id: 'hadith', ding: 'handschrift', name: tk('hadith'), satz: tk('bHadith'), href: seite('/hadith') },
    { id: 'elifbe', ding: 'kloetze', name: tk('elifbe'), satz: tk('bElifbe'), href: seite('/elifbe') },
    ...(lernApp
      ? [
          {
            id: 'lern-app',
            ding: 'laterne' as const,
            name: tl('wissenTitel'),
            satz: t('lesen.app'),
            // Eigenes Wurzel-Layout mit den Oberflächen Deutsch und Türkisch
            href: `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}/islam`,
            lernApp: true,
            marke: vorschau ? t('entwurf.marke') : undefined,
          },
        ]
      : []),
    { id: 'zehn-fragen', ding: 'kofferOffen', name: tf('suche'), satz: tf('untertitel'), href: seite('/zehn-fragen') },
  ];
  return (
    <section
      aria-labelledby="lesen-und-ueben"
      data-wissen="lesen"
      className="mx-auto flex max-w-(--container-inhalt) flex-col gap-3 px-4 pt-8 pb-abschnitt md:gap-6 md:px-8 md:pt-12"
    >
      <h2 id="lesen-und-ueben" className="text-display-2 font-bold text-balance">
        {t('lesen.titel')}
      </h2>
      <ul>
        {bretter.map((b) => (
          <li key={b.id} className="lesebrett">
            <Gegenstand name={b.ding} className="lesebrett-ding" />
            <h3 className="lesebrett-name flex flex-wrap items-center gap-x-4 gap-y-1">
              {b.lernApp ? (
                <a href={b.href} className={NAME}>
                  {b.name}
                </a>
              ) : (
                <NextLink data-titelwort href={b.href} prefetch={false} className={NAME}>
                  {b.name}
                </NextLink>
              )}
              {b.marke ? <EntwurfMarke text={b.marke} className="text-16" /> : null}
            </h3>
            <p className="lesebrett-satz max-w-text text-18 leading-snug text-pretty text-tinte-2 md:text-20">{b.satz}</p>
            <ArrowRight aria-hidden className="lesebrett-pfeil size-7 text-gruen-700 md:size-9" />
          </li>
        ))}
      </ul>
    </section>
  );
}
