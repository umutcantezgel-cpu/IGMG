import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { HatimStand, KNOPF_GOLD, tagText } from '@/components/website/hatim/HatimKarte';
import { HatimLegende, HatimWandLinks } from '@/components/website/hatim/HatimWand';
import { morphStil } from '@/components/website/morph';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { text } from '@/lib/i18n/inhalt';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeHatimIds, ladeHatimOeffentlich } from '@/server/queries/hatim';

export const ensureStatic = 'navigation';

/** Beim Bau alle veröffentlichten Hatims; neue entstehen bei der ersten Anfrage (ensureStatic verlangt ≥ 1 Wert). */
export async function generateStaticParams() {
  const ids = (await funktionAn('hatim')) ? await ladeHatimIds() : [];
  return (ids.length ? ids : ['_']).map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/hatim/[id]'>): Promise<Metadata> {
  const { locale, id } = await params;
  const h = await ladeHatimOeffentlich(id);
  if (!h) return {};
  const t = await getTranslations('hatim');
  return metadatenFuer({
    pfad: { pathname: '/hatim/[id]', params: { id } },
    titel: `${text(h.titel, locale as Locale)} – ${t('titel')}`,
    beschreibung: t('metaBeschreibung'),
  });
}

/** Hatim im Detail (B-19): die große Zahl, der Weg zur Übernahme und der Kasten der 30 Cüz mit Stand (ohne Namen);
 * jedes Bett führt in den Koran-Leser. */
export default function HatimDetailSeite({ params }: PageProps<'/[locale]/hatim/[id]'>) {
  return (
    <Suspense fallback={null}>
      <HatimDetail params={params} />
    </Suspense>
  );
}

async function HatimDetail({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!(await funktionAn('hatim'))) notFound();
  const sprache = locale as Locale;
  const h = await ladeHatimOeffentlich(id);
  if (!h) notFound();
  const [t, tk] = await Promise.all([getTranslations('hatim'), getTranslations('kopf')]);
  const titel = textMitSprache(h.titel, sprache);
  const offen = h.status === 'offen';
  return (
    <Seitenrahmen
      bereich="islam"
      seite="hatim"
      sprachZiel={{ pathname: '/hatim/[id]', params: { id } }}
      pfad={[{ label: tk('islam') }, { label: t('titel'), ziel: '/hatim' }, { label: titel.text }]}
    >
      <PageHeader
        wand="islam"
        kante="var(--color-gruen-950)"
        oben={
          <Link
            href="/hatim"
            className="inline-flex min-h-12 items-center gap-2 self-start text-18 font-bold text-licht-text underline decoration-licht-linie decoration-2 underline-offset-6 outline-licht-text hover:text-licht-text"
          >
            <ArrowLeft aria-hidden className="size-5" />
            {t('zurueck')}
          </Link>
        }
        kennung={t(`status.${h.status}`)}
        titel={titel.text}
        titelLang={titel.lang}
        titelStil={morphStil(`h-${h.id}-titel`, 'text')}
        untertitel={h.anlass?.de ? `${t('anlass')}: ${text(h.anlass, sprache)}` : undefined}
      />
      <section aria-labelledby="hatim-cuz" className="relative -mt-px bg-gruen-950 text-weiss">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-12 px-4 pt-8 pb-abschnitt md:px-8 md:pt-12">
          <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[auto_minmax(0,1fr)]">
            <HatimStand gelesen={h.gelesen} />
            <div className="flex flex-col gap-5 lg:items-end">
              <p className="text-20 lg:text-end">
                {t('beginn', { datum: tagText(h.beginn, sprache) })}
                {h.ziel ? (
                  <>
                    <br />
                    {t('ziel', { datum: tagText(h.ziel, sprache) })}
                  </>
                ) : null}
              </p>
              {offen ? (
                <div className="flex flex-col gap-3 lg:items-end">
                  <Link href="/mein-bereich/hatim" aria-label={t('uebernehmenLabel', { titel: titel.text })} className={KNOPF_GOLD}>
                    {t('uebernehmen')}
                  </Link>
                  <p className="text-18">{t('kontoHinweis')}</p>
                </div>
              ) : null}
              {h.status === 'abgeschlossen' ? (
                <p className="max-w-text font-feder text-24 leading-snug text-pretty md:text-30">{t('vollendetText')}</p>
              ) : null}
            </div>
          </div>
          <div className="grid gap-x-16 gap-y-6 border-t-2 border-weiss pt-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="flex flex-col gap-3">
              <h2 id="hatim-cuz" className="text-display-2 font-bold">
                {t('cuzTitel')}
              </h2>
              <p className="max-w-text text-20 leading-einleitung">{t('cuzEinleitung')}</p>
            </div>
            <div className="flex flex-col gap-4 lg:self-end">
              <h3 className="text-20 font-bold">{t('legende')}</h3>
              <HatimLegende kennung={`cuz-${h.id}`} gelesen={h.gelesen} vergeben={h.vergeben} />
            </div>
          </div>
          <HatimWandLinks kennung={`cuz-${h.id}`} teile={h.teile} stil={morphStil(`h-${h.id}-ring`)} />
        </div>
      </section>
      <p className="mx-auto w-full max-w-(--container-inhalt) px-4 py-abschnitt-klein text-18 text-tinte-2 md:px-8">{t('datenschutz')}</p>
    </Seitenrahmen>
  );
}
