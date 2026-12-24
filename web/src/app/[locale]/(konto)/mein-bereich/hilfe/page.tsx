import '@/app/gestaltung/handbuch.css';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { Herkunft } from '@/components/handbuch/Herkunft';
import { Kapitelsuche } from '@/components/handbuch/Kapitelsuche';
import { Kapiteltreffer } from '@/components/handbuch/Kapiteltreffer';
import { Nische } from '@/components/handbuch/Regal';
import { Bandseite } from '@/components/mein-bereich/Bandseite';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { kapitelnamen, umfang, verzeichnis } from '@/lib/handbuch/buecher';
import { eigeneBaende, orteVon } from '@/lib/handbuch/mein-bereich';
import { finde } from '@/lib/handbuch/suche';
import { verlangeKontoSeite } from '@/lib/konto/zugang';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('bereichshilfe');
  return { title: t('titel') };
}

/**
 * Hilfe in „Mein Bereich“: das Regal mit den Bänden der eigenen Kontoart, mit Suche. Gibt es nur einen, liegt er gleich aufgeschlagen
 * da. Lesen darf auch, wer den zweiten Faktor erst noch einrichtet: Genau das steht im Handbuch.
 */
export default async function HilfeSeite({ searchParams }: PageProps<'/[locale]/mein-bereich/hilfe'>) {
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeKontoSeite(sprache);
  const baende = eigeneBaende(k, sprache);
  if (!baende.length) notFound();
  if (baende.length === 1) return <Bandseite konto={k} band={baende[0]!} baende={baende} seite="/mein-bereich/hilfe" />;

  const [t, { q }] = await Promise.all([getTranslations('bereichshilfe'), searchParams]);
  const frage = typeof q === 'string' ? q.slice(0, 120) : '';
  const regal = pfadFuer('/mein-bereich/hilfe', sprache);
  const treffer = frage.trim() ? finde(verzeichnis(baende), frage) : [];
  const orte = orteVon(baende, sprache);
  return (
    <MeinBereichRahmen konto={k} aktuell="hilfe" titel={t('titel')} untertitel={t('untertitel')} sprachZiel="/mein-bereich/hilfe">
      <div className="flex flex-col gap-10">
        <Kapitelsuche
          regal={regal}
          quelle={`/api/mein/hilfe/verzeichnis?sprache=${sprache}`}
          frage={frage}
          texte={{
            frage: t('regal.frage'),
            beispiel: t('regal.beispiel', { band: baende[0]!.band }),
            suchen: t('regal.suchen'),
            leer: t('regal.leer'),
          }}
        >
          {frage.trim() ? treffer.length ? <Kapiteltreffer regal={regal} treffer={treffer} /> : <p>{t('regal.leer')}</p> : null}
        </Kapitelsuche>
        <Herkunft orte={orte} regal={regal} titel={t('regal.passt')} kapitel={kapitelnamen(baende, Object.values(orte))} />
        <div className="hb-wand">
          <Nische
            id="hb-eigene"
            titel={t('regal.baende')}
            baende={baende.map((b) => ({
              band: b.band,
              titel: b.titel,
              kurz: b.kurz,
              umfang: umfang(b),
              kapitel: t('regal.kapitel', { anzahl: b.kapitel.length }),
              ...(b.nurDeutsch ? { lang: 'de' } : {}),
            }))}
            regal={regal}
            vorn
            gereiht
          />
        </div>
      </div>
    </MeinBereichRahmen>
  );
}
