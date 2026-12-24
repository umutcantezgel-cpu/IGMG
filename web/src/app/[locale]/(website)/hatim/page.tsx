import { ArrowRight, BookOpen } from 'lucide-react';
import type { Metadata } from 'next';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { HatimKarte, HatimZeile } from '@/components/website/hatim/HatimKarte';
import { HatimWandLinks } from '@/components/website/hatim/HatimWand';
import { Kastenweg } from '@/components/website/hatim/Kastenweg';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { entscheide, funktionAn } from '@/lib/funktionen';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeHatimListe } from '@/server/queries/hatim';

export const ensureStatic = 'navigation';

const LEERER_KASTEN = Array.from({ length: 30 }, () => 'frei' as const);

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('hatim');
  return metadatenFuer({ pfad: '/hatim', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/**
 * Hatim (AUFTRAG 3.10, B-19): laufende gemeinsame Hatims als Cüz-Kasten mit dem echten Stand der 30 Cüz und dem Weg zur
 * Übernahme (Mein Bereich, Konto nötig), darunter die drei Schritte zum Mitmachen als Handgriff (`Kastenweg`) und die vollendeten Hatims. Statisch; ohne Funktionsschalter „hatim“ (zur Bauzeit) gibt es die Seite nicht.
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
      {/* Ohne Bogen im Kopf: Das Bild der Seite ist der Kasten gleich darunter */}
      <PageHeader
        wand="islam"
        kennung={t('kennung')}
        titel={t('titel')}
        untertitel={t('untertitel')}
        kante={laufend.length || !liste.length ? 'var(--color-gruen-950)' : undefined}
      />

      {laufend.length ? (
        <section aria-labelledby="hatim-laufend" className="relative -mt-px bg-gruen-950 pt-6 text-weiss md:pt-10">
          <h2 id="hatim-laufend" className="mx-auto max-w-(--container-inhalt) px-4 text-20 font-bold md:px-8 md:text-24">
            {t('laufendTitel')}
          </h2>
          <ul>
            {laufend.map((h) => (
              <li key={h.id} className="border-papier not-first:border-t-8">
                <HatimKarte h={h} sprache={sprache} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Läuft keine Hatim, steht der Kasten leer bereit; seine Betten führen schon jetzt zu den 30 Cüz im Koran-Leser */}
      {liste.length === 0 ? (
        <section aria-labelledby="hatim-leer" className="relative -mt-px bg-gruen-950 text-weiss">
          <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 pt-6 pb-abschnitt md:gap-12 md:px-8 md:pt-12">
            <Abschnittskopf id="hatim-leer" titel={t('leerTitel')} text={t('leerText')} ton="dunkel" />
            <div className="flex flex-col gap-6">
              <p className="flex items-center gap-3 text-20 font-bold text-pretty text-gold md:text-24">
                <BookOpen aria-hidden className="size-7 shrink-0" />
                {t('leerLesen')}
              </p>
              <HatimWandLinks kennung="cuz-leer" teile={LEERER_KASTEN} ohneStand />
            </div>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="hatim-so" className="py-abschnitt">
        <div className="mx-auto max-w-(--container-inhalt) px-4 pb-8 md:px-8 md:pb-12">
          <Abschnittskopf id="hatim-so" titel={t('soGehts.titel')} text={t('kontoHinweis')} />
        </div>
        <Kastenweg schritte={(['schritt1', 'schritt2', 'schritt3'] as const).map((s) => t(`soGehts.${s}`))} />
        <div className="mx-auto flex max-w-(--container-inhalt) flex-wrap items-center gap-x-10 gap-y-6 px-4 pt-10 md:px-8">
          <NextLink
            href={anmeldenHref}
            prefetch={false}
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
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
