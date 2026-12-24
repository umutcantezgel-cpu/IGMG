import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { Bandseite } from '@/components/mein-bereich/Bandseite';
import type { Locale } from '@/i18n/routing';
import { eigeneBaende } from '@/lib/handbuch/mein-bereich';
import { verlangeKontoSeite } from '@/lib/konto/zugang';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

type Eigenschaften = PageProps<'/[locale]/mein-bereich/hilfe/[band]'>;

/** Der Band dieses Kontos; einen fremden gibt es hier nicht (404) */
async function hole(params: Eigenschaften['params']) {
  const sprache = (await getLocale()) as Locale;
  const konto = await verlangeKontoSeite(sprache);
  const baende = eigeneBaende(konto, sprache);
  const { band: name } = await params;
  return { konto, baende, band: baende.find((b) => b.band === name) };
}

export async function generateMetadata({ params }: Eigenschaften): Promise<Metadata> {
  const { band } = await hole(params);
  return { title: band?.titel, description: band?.kurz };
}

/** Hilfe in „Mein Bereich“ › ein Band der eigenen Kontoart */
export default async function HilfeBandSeite({ params }: Eigenschaften) {
  const { konto, baende, band } = await hole(params);
  if (!band) notFound();
  return (
    <Bandseite konto={konto} band={band} baende={baende} seite={{ pathname: '/mein-bereich/hilfe/[band]', params: { band: band.band } }} />
  );
}
