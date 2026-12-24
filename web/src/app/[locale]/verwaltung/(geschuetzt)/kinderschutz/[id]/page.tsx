import { ArrowLeft } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { HilfeBand } from '@/components/verwaltung/HilfeBand';
import { Meldungsakte } from '@/components/verwaltung/kinderschutz/Meldungsakte';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { ladeMeldung } from '@/server/queries/verwaltung/kinderschutz';

/**
 * Eine Meldung (S-08, S-09, S-11): Angaben ohne Inhalt, Kontext nur auf Klick (protokolliert), Status mit Grund,
 * Kanal pausieren oder fortsetzen – auch bei Meldungen gegen eine Leitungsperson (D-02).
 */
export default async function MeldungSeite({ params }: PageProps<'/[locale]/verwaltung/kinderschutz/[id]'>) {
  const a = await verlangeSeitenRecht('meldung.chat.lesen');
  const { id } = await params;
  const t = await getTranslations('verwaltung.kinderschutz');
  const m = /^[0-9a-f-]{36}$/i.test(id) ? await ladeMeldung(id) : null;
  const zurueck = (
    <NextLink
      href="/verwaltung/kinderschutz"
      className="inline-flex min-h-12 items-center gap-2 self-start font-bold text-gruen-800 underline underline-offset-4"
    >
      <ArrowLeft aria-hidden className="size-5" />
      {t('detail.zurueck')}
    </NextLink>
  );
  if (!m)
    return (
      <div className="flex flex-col gap-6">
        {zurueck}
        <ListenLeer text={t('detail.nichtGefunden')} />
      </div>
    );
  const darfBearbeiten = darf(a.rollen, 'meldung.chat.bearbeiten');
  return (
    <div className="flex flex-col gap-8">
      {zurueck}
      <HilfeBand />
      <Meldungsakte meldung={m} darfBearbeiten={darfBearbeiten} />
    </div>
  );
}
