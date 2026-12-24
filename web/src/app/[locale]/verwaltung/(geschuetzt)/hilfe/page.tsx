import '@/app/gestaltung/handbuch.css';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Herkunft } from '@/components/handbuch/Herkunft';
import { Kapitelsuche } from '@/components/handbuch/Kapitelsuche';
import { Kapiteltreffer } from '@/components/handbuch/Kapiteltreffer';
import { type Buchangabe, Nische } from '@/components/handbuch/Regal';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { baendeFuer, kapitelnamen, umfang, verzeichnis } from '@/lib/handbuch/buecher';
import { ORTE_VERWALTUNG } from '@/lib/handbuch/orte';
import { finde } from '@/lib/handbuch/suche';
import type { Band } from '@/lib/handbuch/typen';
import { verlangeSitzung } from '@/lib/rechte/pruefe';

const REGAL = '/verwaltung/hilfe';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('verwaltung.hilfe');
  return { title: t('metaTitel'), description: t('metaBeschreibung') };
}

/**
 * Verwaltung › Handbuch: das Regal. Vorn und groß liegen die Bände für die eigenen Rollen, in der zweiten Nische die übrigen; lesen
 * darf hier jeder alle. Die Suche findet beim Tippen, ohne JavaScript über `?q=`.
 */
export default async function Handbuchregal({ searchParams }: PageProps<'/[locale]/verwaltung/hilfe'>) {
  const a = await verlangeSitzung();
  const [t, { q }] = await Promise.all([getTranslations('verwaltung.hilfe'), searchParams]);
  const frage = typeof q === 'string' ? q.slice(0, 120) : '';
  const baende = baendeFuer('verwaltung');
  const rollen = new Set<string>(a.rollen.map((r) => r.rolle));
  // Im Kopf der Bände stehen Rollen wie in Adressen mit Bindestrich
  const eigene = baende.filter((b) => b.fuer.some((r) => rollen.has(r.replaceAll('-', '_'))));
  const weitere = baende.filter((b) => !eigene.includes(b));
  const angabe = (b: Band): Buchangabe => ({
    band: b.band,
    titel: b.titel,
    kurz: b.kurz,
    umfang: umfang(b),
    kapitel: t('regal.kapitel', { anzahl: b.kapitel.length }),
  });
  const treffer = frage.trim() ? finde(verzeichnis(baende), frage) : [];
  return (
    <>
      <VerwaltungsKopf titel={t('regal.titel')} einleitung={t('regal.einleitung')} />
      <Kapitelsuche
        regal={REGAL}
        frage={frage}
        texte={{ frage: t('regal.frage'), beispiel: t('regal.beispiel'), suchen: t('regal.suchen'), leer: t('regal.leer') }}
      >
        {frage.trim() ? treffer.length ? <Kapiteltreffer regal={REGAL} treffer={treffer} /> : <p>{t('regal.leer')}</p> : null}
      </Kapitelsuche>
      <Herkunft regal={REGAL} titel={t('regal.passt')} kapitel={kapitelnamen(baende, Object.values(ORTE_VERWALTUNG))} />
      <div className="hb-wand">
        {eigene.length ? (
          <Nische
            id="hb-eigene"
            titel={weitere.length ? t('regal.deine') : t('regal.alle')}
            baende={eigene.map(angabe)}
            regal={REGAL}
            vorn
          />
        ) : null}
        {weitere.length ? (
          <Nische
            id="hb-weitere"
            titel={eigene.length ? t('regal.weitere') : t('regal.alle')}
            baende={weitere.map(angabe)}
            regal={REGAL}
            vorn={!eigene.length}
          />
        ) : null}
      </div>
    </>
  );
}
