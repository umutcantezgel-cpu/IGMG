import { ArrowLeft, ShieldCheck } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { DarstellungWahl } from '@/components/verwaltung/lernen/DarstellungWahl';
import { SchuelerTabelle } from '@/components/verwaltung/lernen/SchuelerTabelle';
import { Meldung } from '@/components/verwaltung/Meldung';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { ansichtAus } from '@/lib/lernen/tabelle';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { ladeLehrkraefteFuerTabelle, ladeSchuelertabelle } from '@/server/queries/verwaltung/lernende';

/**
 * Verwaltung › Lernende › Schülertabelle (ADR 0054): alle Schülerinnen und Schüler wie in der bisherigen Google-Tabelle,
 * mit Reitern, Zählern je Klasse, Filtern und Bearbeiten in der Zelle. Die Seite entschlüsselt alle Zeilen einmal und
 * schreibt dafür EINEN Audit-Eintrag (`lernende.tabelle_gelesen` mit der Anzahl); jede Änderung, jede Notiz und jeder
 * Export stehen einzeln im Audit-Log. Gesundheit und SEPA nur mit dem Schalter `anmeldung_beitrag`; der Reiter
 * „Lehrkräfte“ nur mit `gemeindekonto.lesen` (und Konten an).
 */
export default async function Schuelertabelle({ searchParams }: PageProps<'/[locale]/verwaltung/lernende/tabelle'>) {
  const a = await verlangeSeitenRecht('lernende.lesen');
  if (!(await funktionAn('lernplattform'))) notFound();
  const [sp, mitBeitrag, konten] = await Promise.all([searchParams, funktionAn('anmeldung_beitrag'), funktionAn('konten')]);
  const lehrkraefteSehen = konten && darf(a.rollen, 'gemeindekonto.lesen');
  const [t, tg, zeilen, lehrkraefte] = await Promise.all([
    getTranslations('verwaltung.schuelertabelle'),
    getTranslations('verwaltung.shell'),
    ladeSchuelertabelle(a, mitBeitrag),
    lehrkraefteSehen ? ladeLehrkraefteFuerTabelle(a) : Promise.resolve(null),
  ]);
  const importiert = Number.parseInt(String(sp.importiert ?? ''), 10);

  return (
    <>
      <NextLink
        href="/verwaltung/lernende"
        className="inline-flex min-h-12 items-center gap-2 self-start font-bold underline underline-offset-4"
      >
        <ArrowLeft aria-hidden className="size-5" />
        {t('zurueck')}
      </NextLink>
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.inhalte')}
        einleitung={t('einleitung')}
        aktion={<DarstellungWahl aktiv="tabelle" />}
      />
      {Number.isFinite(importiert) && importiert > 0 ? <Meldung art="erfolg">{t('importiert', { anzahl: importiert })}</Meldung> : null}
      <SchuelerTabelle
        zeilen={zeilen}
        lehrkraefte={lehrkraefte}
        start={ansichtAus(sp)}
        heute={berlinerDatum(new Date())}
        mitBeitrag={mitBeitrag}
        rechte={{ bearbeiten: darf(a.rollen, 'lernende.bearbeiten'), aufnehmen: darf(a.rollen, 'lernende.aufnehmen') }}
      />
      <p className="flex items-start gap-2 text-16 text-tinte-2">
        <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
        {t('protokolliert')}
      </p>
    </>
  );
}
