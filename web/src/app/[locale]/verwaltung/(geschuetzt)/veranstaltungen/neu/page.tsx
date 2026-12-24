import { ArrowLeft } from 'lucide-react';
import NextLink from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { VeranstaltungsFormular } from '@/components/verwaltung/veranstaltungen/VeranstaltungsFormular';
import { organisationsFilter, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { gebetstage } from '@/lib/termine/lesen';
import { NEUE_VERANSTALTUNG } from '@/lib/veranstaltung/formularwerte';
import { speichereVeranstaltung } from '@/server/actions/veranstaltungen';
import { ladeGebetszeitenAbHeute } from '@/server/queries/gebetszeiten';
import { ladeBildAuswahl } from '@/server/queries/verwaltung/medien';
import { formularOptionen } from '../formular-optionen';

/** Verwaltung › Neue Veranstaltung (V02 „Neue Veranstaltung“ – als eigene Seite statt Dialog, ABWEICHUNGEN A-V02). */
export default async function NeueVeranstaltung() {
  const a = await verlangeSeitenRecht('veranstaltung.lesen');
  const filter = organisationsFilter(a.rollen, 'veranstaltung.bearbeiten');
  if (filter !== null && filter.length === 0) redirect('/verwaltung/kein-zugriff');
  const [t, optionen, bilder, zeiten] = await Promise.all([
    getTranslations('verwaltung.veranstaltungen'),
    formularOptionen(a),
    ladeBildAuswahl(),
    ladeGebetszeitenAbHeute(),
  ]);
  const startwerte = { ...NEUE_VERANSTALTUNG, organisation: optionen.organisationen[0]?.wert ?? '' };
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
      <VerwaltungsKopf titel={t('neu')} kennung={tg('gruppe.inhalte')} einleitung={t('neuEinleitung')} />
      <VeranstaltungsFormular
        aktion={speichereVeranstaltung}
        startwerte={startwerte}
        modus="neu"
        {...optionen}
        bilder={bilder}
        gebete={{ heute: zeiten.referenz, tage: gebetstage(zeiten) }}
      />
    </>
  );
}
