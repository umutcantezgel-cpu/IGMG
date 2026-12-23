import { ArrowRight, BookOpen } from 'lucide-react';
import type { Metadata } from 'next';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { HatimKarte, HatimZeile } from '@/components/website/hatim/HatimKarte';
import { HatimWandLinks } from '@/components/website/hatim/HatimWand';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { entscheide, funktionAn } from '@/lib/funktionen';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeHatimListe } from '@/server/queries/hatim';

export const ensureStatic = 'navigation';

const LEERE_WAND = Array.from({ length: 30 }, () => 'frei' as const);

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('hatim');
  return metadatenFuer({ pfad: '/hatim', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/**
 * Hatim (AUFTRAG 3.10, B-19): laufende gemeinsame Hatims als Regal mit dem echten Stand der 30 Cüz und dem Weg zur
 * Übernahme (Mein Bereich, Konto nötig), darunter die drei Schritte zum Mitmachen und die vollendeten Hatims. Statisch; ohne Funktionsschalter „hatim“ (zur Bauzeit) gibt es die Seite nicht.
 */
export default async function HatimSeite() {
  if (!(await funktionAn('hatim'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const [t, tk, liste] = await Promise.all([getTranslations('hatim'), getTranslations('kopf'), ladeHatimListe()]);
  // Dieselbe Anmeldeseite wie im Kopf (Vorführung mit Testzugang: ADR 0052)
  const anmeldenHref = !vorfuehrung() && entscheide('konten', process.env, null) ? pfadFuer('/anmelden', sprache) : '/verwaltung/anmelden';
  const laufend = liste.filter((h) => h.status === 'offen');
  const vollendet = liste.filter((h) => h.status === 'abgeschlossen');
  return (
    <Seitenrahmen bereich="islam" seite="hatim" sprachZiel="/hatim" pfad={[{ label: tk('islam') }, { label: t('titel') }]}>
      <PageHeader seite="hatim" wand="islam" kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />

      {laufend.length ? (
        <section aria-labelledby="hatim-laufend" className="pt-10 md:pt-14">
          <h2 id="hatim-laufend" className="mx-auto max-w-(--container-inhalt) px-4 pb-8 text-display-2 font-bold md:px-8">
            {t('laufendTitel')}
          </h2>
          <ul className="flex flex-col gap-2">
            {laufend.map((h) => (
              <li key={h.id}>
                <HatimKarte h={h} sprache={sprache} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Läuft keine Hatim, wartet das volle Regal; seine Bände führen schon jetzt zu den 30 Cüz im Koran-Leser */}
      {liste.length === 0 ? (
        <section aria-labelledby="hatim-leer" className="mt-10 bg-gruen-950 text-weiss md:mt-14">
          <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:px-8">
            <Abschnittskopf id="hatim-leer" titel={t('leerTitel')} text={t('leerText')} ton="dunkel" />
            <div className="flex flex-col gap-6">
              <p className="flex items-center gap-3 text-20 font-bold text-pretty text-gold md:text-24">
                <BookOpen aria-hidden className="size-7 shrink-0" />
                {t('leerLesen')}
              </p>
              <HatimWandLinks teile={LEERE_WAND} ohneStand />
            </div>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="hatim-so" className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:px-8">
        <Abschnittskopf id="hatim-so" titel={t('soGehts.titel')} text={t('kontoHinweis')} />
        <ol className="grid gap-x-12 gap-y-6 md:grid-cols-3">
          {(['schritt1', 'schritt2', 'schritt3'] as const).map((s, i) => (
            <li
              key={s}
              className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-4 border-t-2 border-tinte pt-5 md:grid-cols-1 md:content-start"
            >
              <span aria-hidden className="zeit text-anzeige-96 leading-none text-gruen-700 lg:text-anzeige-144">
                {i + 1}
              </span>
              <span className="max-w-text text-20 leading-einleitung text-pretty md:text-24 md:leading-snug">{t(`soGehts.${s}`)}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
          <NextLink
            href={anmeldenHref}
            prefetch={false}
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-zypresse px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss"
          >
            {tk('anmelden')}
            <ArrowRight aria-hidden className="size-5" />
          </NextLink>
          <p className="max-w-text flex-1 basis-80 text-18 text-tinte-2">{t('datenschutz')}</p>
        </div>
      </section>

      {vollendet.length ? (
        <section
          aria-labelledby="hatim-vollendet"
          className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 pb-abschnitt md:px-8"
        >
          <h2 id="hatim-vollendet" className="text-display-2 font-bold">
            {t('vollendetTitel')}
          </h2>
          <ul className="border-t-2 border-tinte">
            {vollendet.map((h) => (
              <li key={h.id}>
                <HatimZeile h={h} sprache={sprache} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Seitenrahmen>
  );
}
