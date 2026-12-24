import { ArrowLeft, ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Meldung } from '@/components/verwaltung/Meldung';
import { EsHaengt } from '@/components/verwaltung/neuigkeiten/EsHaengt';
import { formularWerte } from '@/components/verwaltung/neuigkeiten/formularwerte';
import { NeuigkeitsFormular } from '@/components/verwaltung/neuigkeiten/NeuigkeitsFormular';
import { istTrauer } from '@/components/website/nachrichten/bildwahl';
import { darf, organisationsFilter, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { speichereNeuigkeit } from '@/server/actions/neuigkeiten';
import { ladeBildAuswahl } from '@/server/queries/verwaltung/medien';
import { ladeNachrichtFuerVerwaltung } from '@/server/queries/verwaltung/neuigkeiten';
import { formularOptionen } from '../formular-optionen';

/**
 * Verwaltung › Nachricht bearbeiten. Im Papierkorb nur lesen. Fremde Organisation: wie nicht vorhanden (404), damit
 * die Seite keine Auskunft über fremde Beiträge gibt (K-06). Die Abfrage prüft die Organisation selbst.
 */
export default async function NachrichtBearbeiten({ params, searchParams }: PageProps<'/[locale]/verwaltung/neuigkeiten/[id]'>) {
  const a = await verlangeSeitenRecht('nachricht.lesen');
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const filter = organisationsFilter(a.rollen, 'nachricht.lesen');
  const z = await ladeNachrichtFuerVerwaltung(id, filter);
  if (!z) notFound();
  const [t, optionen] = await Promise.all([getTranslations('verwaltung.neuigkeiten'), formularOptionen(a)]);
  const nurLesen = !darf(a.rollen, 'nachricht.bearbeiten', { organisation: z.organisation }) || z.imPapierkorbSeit !== null;
  const bilder = nurLesen ? [] : await ladeBildAuswahl();
  // Organisation des Beitrags immer in der Auswahl (Lesemodus im Papierkorb)
  const organisationen = optionen.organisationen.some((o) => o.wert === (z.organisation ?? ''))
    ? optionen.organisationen
    : [...optionen.organisationen, { wert: z.organisation ?? '', label: z.organisation ? z.organisation.toUpperCase() : t('allgemein') }];
  const tg = await getTranslations('verwaltung.shell');
  // Mit einem Datum in der Zukunft ist sie noch nicht zu sehen (wie `sichtbarInListen`): kein Weg auf eine Seite, die es nicht gibt
  const oeffentlich =
    z.status === 'veroeffentlicht' && !z.imPapierkorbSeit && z.veroeffentlichtAm !== null && z.veroeffentlichtAm <= new Date();
  // Bei einem Trauerfall bleibt es beim leisen Hinweis
  const haengt = Boolean(sp.angelegt || sp.haengt) && oeffentlich && !istTrauer(z.titel.de);
  return (
    <>
      <NextLink
        href="/verwaltung/neuigkeiten"
        className="inline-flex min-h-12 items-center gap-2 self-start font-bold underline underline-offset-4"
      >
        <ArrowLeft aria-hidden className="size-5" />
        {t('zurueck')}
      </NextLink>
      <VerwaltungsKopf
        titel={t('bearbeiten')}
        kennung={tg('gruppe.inhalte')}
        einleitung={z.titel.de}
        aktion={
          oeffentlich && !haengt ? (
            <NextLink
              href={`/nachrichten/${z.slug}`}
              prefetch={false}
              className="inline-flex min-h-12 items-center gap-2 font-bold underline underline-offset-4"
            >
              {t('oeffentlichAnsehen')}
              <ArrowRight aria-hidden className="size-4" />
            </NextLink>
          ) : null
        }
      />
      {haengt ? (
        <EsHaengt
          neuigkeit={{ slug: z.slug, titel: z.titel.de, kategorie: z.kategorie }}
          rubrik={optionen.kategorien.find((k) => k.wert === z.kategorie)?.label}
          bild={bilder.find((b) => b.id === z.bildId)}
          text={t(sp.haengt ? 'jetztDraussen' : 'angelegt')}
        />
      ) : sp.angelegt ? (
        <Meldung art="erfolg">{t('angelegt')}</Meldung>
      ) : null}
      {z.imPapierkorbSeit ? <Meldung art="info">{t('imPapierkorb')}</Meldung> : null}
      <NeuigkeitsFormular
        aktion={speichereNeuigkeit}
        startwerte={formularWerte(z)}
        texte={{ de: z.inhalt?.de ?? null, tr: z.inhalt?.tr ?? null, en: z.inhalt?.en ?? null }}
        modus="bearbeiten"
        kategorien={optionen.kategorien}
        organisationen={organisationen}
        bilder={bilder}
        nurLesen={nurLesen}
        zuletzt={z.aktualisiertAm.toISOString()}
      />
    </>
  );
}
