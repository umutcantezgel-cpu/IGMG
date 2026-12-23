import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { LEKTIONEN, lektionFuer } from '@/lib/elifbe/lektionen';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { LektionAnsicht } from './LektionAnsicht';

export const ensureStatic = 'navigation';

export function generateStaticParams() {
  return LEKTIONEN.map((l) => ({ lektion: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; lektion: string }> }): Promise<Metadata> {
  const { lektion } = await params;
  const l = lektionFuer(lektion);
  if (!l) return {};
  const t = await getTranslations('elifbe');
  return metadatenFuer({
    pfad: { pathname: '/elifbe/lektion/[lektion]', params: { lektion: l.slug } },
    titel: `${t(`lektionen.${l.schluessel}.titel`)} – ${t('lektion.kennung', { nr: l.nr, anzahl: LEKTIONEN.length })}`,
    beschreibung: t('lektion.untertitel', { kurz: t(`lektionen.${l.schluessel}.kurz`) }),
  });
}

/** Lektion /elifbe/lektion/[lektion]: berechnete Silbentafel und Lesereihen (`params` ohne `<Suspense>`: Begründung in `quran/[sure]`). */
export default async function LektionSeite({ params }: { params: Promise<{ locale: string; lektion: string }> }) {
  const { lektion } = await params;
  const l = lektionFuer(lektion);
  if (!l) notFound();
  return <LektionAnsicht lektion={l} />;
}
