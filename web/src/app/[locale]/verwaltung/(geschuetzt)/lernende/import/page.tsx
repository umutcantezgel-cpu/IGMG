import { ArrowLeft } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { ImportAssistent } from '@/components/verwaltung/lernen/ImportAssistent';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { funktionAn } from '@/lib/funktionen';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';

/**
 * Verwaltung › Lernende › Import (ADR 0054): die bisherige Google-Tabelle als CSV übernehmen – hochladen, Vorschau mit
 * Spaltenzuordnung und Fehlern je Zeile, dann übernehmen. Nur mit `lernende.aufnehmen`; Audit `lernende.importiert`.
 */
export default async function SchuelerImport() {
  await verlangeSeitenRecht('lernende.aufnehmen');
  if (!(await funktionAn('lernplattform'))) notFound();
  const [t, tg, mitGesundheit] = await Promise.all([
    getTranslations('verwaltung.schuelertabelle'),
    getTranslations('verwaltung.shell'),
    funktionAn('anmeldung_beitrag'),
  ]);
  return (
    <>
      <NextLink
        href="/verwaltung/lernende/tabelle"
        className="inline-flex min-h-12 items-center gap-2 self-start font-bold underline underline-offset-4"
      >
        <ArrowLeft aria-hidden className="size-5" />
        {t('zurTabelle')}
      </NextLink>
      <VerwaltungsKopf titel={t('import.titel')} kennung={tg('gruppe.inhalte')} einleitung={t('import.einleitung')} />
      <ImportAssistent mitGesundheit={mitGesundheit} />
    </>
  );
}
