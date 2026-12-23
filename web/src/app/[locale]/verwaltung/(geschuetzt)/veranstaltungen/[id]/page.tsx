import { ArrowLeft, ExternalLink, ImagePlus } from 'lucide-react';
import NextLink from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Meldung } from '@/components/verwaltung/Meldung';
import { VeranstaltungsFormular } from '@/components/verwaltung/veranstaltungen/VeranstaltungsFormular';
import { darf, organisationsFilter, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { gebetstage } from '@/lib/termine/lesen';
import { formularWerte } from '@/lib/veranstaltung/formularwerte';
import { speichereVeranstaltung } from '@/server/actions/veranstaltungen';
import { ladeGebetszeitenFenster } from '@/server/queries/gebetszeiten';
import { ladeBildAuswahl } from '@/server/queries/verwaltung/medien';
import { ladeVeranstaltungFuerVerwaltung } from '@/server/queries/verwaltung/veranstaltungen';
import { formularOptionen } from '../formular-optionen';

/** Verwaltung › Veranstaltung bearbeiten (V02). Im Papierkorb: nur lesen. Fremde Organisation: kein Zugriff. */
export default async function VeranstaltungBearbeiten({ params, searchParams }: PageProps<'/[locale]/verwaltung/veranstaltungen/[id]'>) {
  const a = await verlangeSeitenRecht('veranstaltung.lesen');
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const z = await ladeVeranstaltungFuerVerwaltung(id);
  if (!z) notFound();
  // Organisationsredaktion: fremde Organisationen weder bearbeiten noch lesen (K-06, Befund SP-P3 M1)
  const filter = organisationsFilter(a.rollen, 'veranstaltung.bearbeiten');
  if (filter !== null && !(z.organisation && filter.includes(z.organisation))) redirect('/verwaltung/kein-zugriff');
  const [t, optionen] = await Promise.all([getTranslations('verwaltung.veranstaltungen'), formularOptionen(a)]);
  const nurLesen = !darf(a.rollen, 'veranstaltung.bearbeiten', { organisation: z.organisation }) || z.imPapierkorbSeit !== null;
  const [bilder, zeiten] = await Promise.all([nurLesen ? [] : ladeBildAuswahl(), ladeGebetszeitenFenster()]);
  // Organisation des Datensatzes immer in der Auswahl (Lesemodus im Papierkorb)
  const organisationen = optionen.organisationen.some((o) => o.wert === (z.organisation ?? ''))
    ? optionen.organisationen
    : [...optionen.organisationen, { wert: z.organisation ?? '', label: z.organisation ? z.organisation.toUpperCase() : t('allgemein') }];
  const [tg, ta] = await Promise.all([getTranslations('verwaltung.shell'), getTranslations('verwaltung.aushang')]);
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
        titel={t('bearbeiten')}
        kennung={tg('gruppe.inhalte')}
        einleitung={z.titel.de}
        aktion={
          z.status === 'veroeffentlicht' && !z.imPapierkorbSeit ? (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <NextLink
                href={`/veranstaltungen/${z.slug}`}
                prefetch={false}
                className="inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4"
              >
                {t('oeffentlichAnsehen')}
                <ExternalLink aria-hidden className="size-4" />
              </NextLink>
              <NextLink
                href={`/verwaltung/aushang?termin=${z.id}`}
                className="inline-flex min-h-12 druck items-center gap-2 rounded-pill bg-gruen-950 px-5 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
              >
                <ImagePlus aria-hidden className="size-5" />
                {ta('ausTermin')}
              </NextLink>
            </div>
          ) : null
        }
      />
      {sp.angelegt ? <Meldung art="erfolg">{t('angelegt')}</Meldung> : null}
      {z.imPapierkorbSeit ? <Meldung art="info">{t('imPapierkorb')}</Meldung> : null}
      <VeranstaltungsFormular
        aktion={speichereVeranstaltung}
        startwerte={formularWerte(z)}
        modus="bearbeiten"
        kategorien={optionen.kategorien}
        organisationen={organisationen}
        bilder={bilder}
        nurLesen={nurLesen}
        zuletzt={z.aktualisiertAm.toISOString()}
        gebete={{ heute: zeiten.referenz, tage: gebetstage(zeiten) }}
      />
    </>
  );
}
