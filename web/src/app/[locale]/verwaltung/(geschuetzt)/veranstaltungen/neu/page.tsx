import { ArrowLeft } from 'lucide-react';
import NextLink from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { VeranstaltungsFormular } from '@/components/verwaltung/veranstaltungen/VeranstaltungsFormular';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { darf, organisationsFilter, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { gebetstage } from '@/lib/termine/lesen';
import { alsVorlage, NEUE_VERANSTALTUNG } from '@/lib/veranstaltung/formularwerte';
import { speichereVeranstaltung } from '@/server/actions/veranstaltungen';
import { ladeGebetszeitenAbHeute } from '@/server/queries/gebetszeiten';
import { ladeBildAuswahl } from '@/server/queries/verwaltung/medien';
import { ladeVeranstaltungFuerVerwaltung } from '@/server/queries/verwaltung/veranstaltungen';
import { formularOptionen } from '../formular-optionen';

/**
 * Verwaltung › Neue Veranstaltung (V02 „Neue Veranstaltung“ – als eigene Seite statt Dialog, ABWEICHUNGEN A-V02).
 * `?von=<id>` nimmt einen früheren Termin als Vorlage („Noch einmal“): nur, wer ihn lesen darf, und nie aus dem Papierkorb.
 */
export default async function NeueVeranstaltung({ searchParams }: PageProps<'/[locale]/verwaltung/veranstaltungen/neu'>) {
  const a = await verlangeSeitenRecht('veranstaltung.lesen');
  const filter = organisationsFilter(a.rollen, 'veranstaltung.bearbeiten');
  if (filter !== null && filter.length === 0) redirect('/verwaltung/kein-zugriff');
  const { von } = await searchParams;
  const alt = typeof von === 'string' ? await ladeVeranstaltungFuerVerwaltung(von) : null;
  const vorlage =
    alt && !alt.imPapierkorbSeit && darf(a.rollen, 'veranstaltung.bearbeiten', { organisation: alt.organisation }) ? alt : null;
  const [t, optionen, bilder, zeiten] = await Promise.all([
    getTranslations('verwaltung.veranstaltungen'),
    formularOptionen(a),
    ladeBildAuswahl(),
    ladeGebetszeitenAbHeute(),
  ]);
  const kopie = vorlage ? alsVorlage(vorlage) : null;
  const startwerte = kopie?.werte ?? { ...NEUE_VERANSTALTUNG, organisation: optionen.organisationen[0]?.wert ?? '' };
  const tg = await getTranslations('verwaltung.shell');
  return (
    <>
      <NextLink
        href="/verwaltung/veranstaltungen"
        className="inline-flex min-h-11 items-center gap-2 self-start font-bold underline underline-offset-4"
      >
        <ArrowLeft aria-hidden className="size-5" />
        {t('zurueck')}
      </NextLink>
      <VerwaltungsKopf
        titel={vorlage ? t('nochmalTitel') : t('neu')}
        kennung={tg('gruppe.inhalte')}
        einleitung={
          vorlage
            ? t('nochmalEinleitung', { titel: vorlage.titel.de, datum: datumOhneWochentag(vorlage.beginn, 'de') })
            : t('neuEinleitung')
        }
      />
      <VeranstaltungsFormular
        aktion={speichereVeranstaltung}
        key={vorlage?.id}
        startwerte={startwerte}
        vorlage={kopie ? { datum: kopie.datum, pruefen: kopie.pruefen } : undefined}
        modus="neu"
        {...optionen}
        bilder={bilder}
        gebete={{ heute: zeiten.referenz, tage: gebetstage(zeiten) }}
      />
    </>
  );
}
