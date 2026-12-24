import { ArrowLeft } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Geraetevorrat } from '@/components/ehrenamt/Geraetevorrat';
import { DienstFormular } from '@/components/verwaltung/ehrenamt/DienstFormular';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { SYMBOLE } from '@/lib/ehrenamt/symbole';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { legeDienstAn } from '@/server/actions/ehrenamt';
import { formularAngaben } from '../formular-angaben';

const ZWEI_STUNDEN = 7_200_000;

/** Verwaltung › Neuer Dienst. `?termin=<id>` (von der Veranstaltung aus) belegt Termin, Tag und Uhrzeit vor. */
export default async function NeuerDienst({ searchParams }: PageProps<'/[locale]/verwaltung/ehrenamt/neu'>) {
  const a = await verlangeSeitenRecht('ehrenamt.bearbeiten');
  if (!(await funktionAn('ehrenamt'))) notFound();
  const jetzt = new Date();
  const [t, tg, suche, angaben] = await Promise.all([
    getTranslations('verwaltung.ehrenamt'),
    getTranslations('verwaltung.shell'),
    searchParams,
    formularAngaben(a, jetzt),
  ]);
  const termin = angaben.veranstaltungen.find((v) => v.id === suche.termin);
  const zeiten: Record<string, string> =
    termin && !termin.ganztaegig
      ? { von: uhrzeitBerlin(termin.beginn), bis: uhrzeitBerlin(termin.ende ?? new Date(termin.beginn.getTime() + ZWEI_STUNDEN)) }
      : {};
  return (
    <>
      <NextLink
        href="/verwaltung/ehrenamt"
        className="inline-flex min-h-12 items-center gap-2 self-start font-bold underline underline-offset-4"
      >
        <ArrowLeft aria-hidden className="size-5" />
        {t('zurueck')}
      </NextLink>
      <Geraetevorrat symbole={SYMBOLE} />
      <VerwaltungsKopf titel={t('neuTitel')} kennung={tg('gruppe.betrieb')} />
      <DienstFormular
        aktion={legeDienstAn}
        modus="neu"
        worte={angaben.worte}
        termine={angaben.termine}
        startwerte={{
          symbol: 'tee',
          plaetze: '3',
          ohneKonto: '0',
          abstand: 'einmal',
          sichtbar: 'zeigen',
          ...(termin ? { veranstaltungId: termin.id, datum: berlinerDatum(termin.beginn), ...zeiten } : {}),
        }}
      />
    </>
  );
}
