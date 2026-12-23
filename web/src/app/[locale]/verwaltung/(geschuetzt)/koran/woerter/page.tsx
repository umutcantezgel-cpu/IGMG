import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { schriftQuran } from '@/app/schriften-quran';
import { KoranNavigation } from '@/components/verwaltung/koran/Teile';
import { QURAN_RECHTE, verlangeKoranZugang } from '@/components/verwaltung/koran/zugang';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { prozent } from '@/lib/religioes/freigabe';
import { ladeSurenFortschritt, type SureFortschritt } from '@/server/queries/verwaltung/koran';

/**
 * Verwaltung › Koran & Hadith › Wortbedeutungen (ADR 0030, MN-05): die 114 Suren als Fliesenwand. Jede Fliese füllt sich von unten
 * mit Glasur, so weit die Bedeutungen geprüft sind (Deutsch und Türkisch gemittelt); was auf eine Prüfung wartet, trägt einen
 * goldenen Stern. Cüz 30 steht als Empfehlung vorn.
 */
export default async function WoerterSeite() {
  await verlangeKoranZugang(QURAN_RECHTE);
  const [t, { suren, cuz30Ab }] = await Promise.all([getTranslations('verwaltung.koran'), ladeSurenFortschritt()]);
  const anteil = (teil: number, s: SureFortschritt) =>
    t('woerter.fortschritt', { teil, gesamt: s.formen, prozent: prozent(teil, s.formen) });

  const wand = (liste: SureFortschritt[], beschriftung: string) => (
    <ul aria-label={beschriftung} className="surenwand">
      {liste.map((s) => (
        <li key={s.nr}>
          <NextLink
            href={`/verwaltung/koran/woerter/${s.nr}`}
            prefetch={false}
            className="surenfliese"
            style={{ '--voll': s.formen ? (s.de + s.tr) / (2 * s.formen) : 0 } as CSSProperties}
            data-fertig={s.formen > 0 && s.de >= s.formen && s.tr >= s.formen ? '' : undefined}
          >
            <span className="flex w-full items-start justify-between gap-2">
              <span className="zeit text-20 leading-none font-bold">
                {s.nr}
                <span className="sr-only">.</span>
              </span>
              <span lang="ar" dir="rtl" className="min-w-0 font-quran text-24 leading-none">
                {s.nameAr}
              </span>
            </span>
            <span className="mt-auto max-w-full text-16 leading-tight font-bold wrap-break-word hyphens-auto md:text-18">
              {s.umschrift || s.nr}
            </span>
            <span aria-hidden className="flex w-full flex-wrap justify-between gap-x-2 zeit text-16 leading-tight">
              <span>{t('woerter.formen', { anzahl: s.formen })}</span>
              {s.de + s.tr > 0 ? (
                <span>
                  DE {prozent(s.de, s.formen)} · TR {prozent(s.tr, s.formen)}
                </span>
              ) : null}
            </span>
            <span className="sr-only">
              {t('woerter.formen', { anzahl: s.formen })}, {t('woerter.spalteDe')}: {anteil(s.de, s)}, {t('woerter.spalteTr')}:{' '}
              {anteil(s.tr, s)}
              {s.offen ? `, ${t('woerter.spalteOffen')}:` : null}
            </span>
            {s.offen ? <span className="surenfliese-offen zeit sternform">{s.offen}</span> : null}
          </NextLink>
        </li>
      ))}
    </ul>
  );

  const cuz30 = suren.filter((s) => s.nr >= cuz30Ab);
  const uebrige = suren.filter((s) => s.nr < cuz30Ab);
  const summe = (f: (s: SureFortschritt) => number) => suren.reduce((n, s) => n + f(s), 0);
  const formen = summe((s) => s.formen);
  const stand = [
    [t('woerter.spalteDe'), summe((s) => s.de)],
    [t('woerter.spalteTr'), summe((s) => s.tr)],
    [t('woerter.spalteOffen'), summe((s) => s.offen)],
  ] as const;
  return (
    <div className={`flex flex-col gap-8 ${schriftQuran.variable}`}>
      <VerwaltungsKopf kennung={t('kennung')} titel={t('woerter.titel')} einleitung={t('woerter.einleitung')} />
      <KoranNavigation aktiv="woerter" />
      {suren.length === 0 ? (
        <ListenLeer text={t('woerter.leer')} />
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-x-6 max-md:gap-x-4">
            {stand.map(([name, zahl], i) => (
              <div key={name} className="flex min-w-0 flex-col justify-between gap-1">
                <dt className="text-16 text-tinte-2 max-md:hyphens-auto">{name}</dt>
                <dd className="zeit text-24 leading-none font-bold md:text-36">{i < 2 ? `${prozent(zahl, formen)} %` : zahl}</dd>
              </div>
            ))}
          </dl>
          <section aria-labelledby="woerter-cuz30" className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 id="woerter-cuz30" className="text-30 font-bold">
                {t('woerter.cuz30Titel')}
              </h2>
              <p className="max-w-text text-18 text-tinte-2">{t('woerter.cuz30Text')}</p>
            </div>
            {wand(cuz30, `${t('woerter.tabelle')} – ${t('woerter.cuz30Titel')}`)}
          </section>
          <section aria-labelledby="woerter-alle" className="flex flex-col gap-4">
            <h2 id="woerter-alle" className="text-30 font-bold">
              {t('woerter.alleTitel')}
            </h2>
            {wand(uebrige, `${t('woerter.tabelle')} – ${t('woerter.alleTitel')}`)}
          </section>
        </>
      )}
    </div>
  );
}
