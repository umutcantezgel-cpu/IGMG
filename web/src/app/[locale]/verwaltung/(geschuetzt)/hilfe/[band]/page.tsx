import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations } from 'next-intl/server';
import { Buchband } from '@/components/handbuch/Buchband';
import { holeKapiteltexte } from '@/components/handbuch/holeTexte';
import { adressenIn, adressenVon, aufnahmenZu, findeBand } from '@/lib/handbuch/buecher';
import { oeffnetVerwaltung, wegeZu } from '@/lib/handbuch/zugang';
import { verlangeSitzung } from '@/lib/rechte/pruefe';
import { ladeSchalter } from '@/server/queries/verwaltung/uebersicht';

const REGAL = '/verwaltung/hilfe';

export async function generateMetadata({ params }: PageProps<'/[locale]/verwaltung/hilfe/[band]'>): Promise<Metadata> {
  const band = findeBand('verwaltung', (await params).band);
  return { title: band?.titel, description: band?.kurz };
}

/** Verwaltung › Handbuch › ein Band. Lesen darf in der Verwaltung jeder alle; Links bekommt nur, was die Rolle öffnen darf. */
export default async function HandbuchBand({ params }: PageProps<'/[locale]/verwaltung/hilfe/[band]'>) {
  const a = await verlangeSitzung();
  const band = findeBand('verwaltung', (await params).band);
  if (!band) notFound();
  const [t, f, schalter] = await Promise.all([getTranslations('verwaltung.hilfe'), getFormatter(), ladeSchalter()]);
  return (
    <Buchband
      band={band}
      regal={REGAL}
      r={{
        aufnahmen: aufnahmenZu(band.kapitel),
        texte: holeKapiteltexte(t),
        wege: wegeZu([...adressenIn(band.vorspann), ...adressenVon(band.kapitel)], oeffnetVerwaltung(a.rollen, schalter)),
      }}
      texte={{
        zurueck: t('band.zurueck'),
        inhalt: t('band.inhalt'),
        drucken: t('band.drucken'),
        stand: t('band.stand', {
          datum: f.dateTime(new Date(`${band.stand}T12:00:00Z`), { day: 'numeric', month: 'long', year: 'numeric' }),
        }),
        vorher: t('band.vorher'),
        nachher: t('band.nachher'),
        heft: t('band.heft'),
        entwurf: t('blatt.entwurf'),
      }}
    />
  );
}
