import '@/app/gestaltung/handbuch.css';
import { getLocale, getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { Blattband } from '@/components/handbuch/Blattband';
import { pfadFuer, type Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { eigeneBaende, orteVon } from '@/lib/handbuch/mein-bereich';
import { ortZu } from '@/lib/handbuch/orte';
import type { Konto } from '@/lib/rechte/gemeinde';

/**
 * Stoffband „So geht das“ im Kopf einer Seite von „Mein Bereich“. Welches Kapitel es aufschlägt, hängt vom Konto ab. Gibt es zu dieser
 * Seite keines, kommt `null`: Der Kopf hält dann auch keinen Platz frei.
 */
export async function holeHilfeband(konto: Konto, seite: Ziel, buehne: 'kopf' | 'haus' | 'kind' | 'blatt' = 'kopf') {
  const sprache = (await getLocale()) as Locale;
  const orte = orteVon(eigeneBaende(konto, sprache), sprache);
  if (!ortZu(orte, pfadFuer(seite, sprache))) return null;
  const t = await getTranslations('bereichshilfe.blatt');
  return (
    <div className="hb-hausband" data-buehne={buehne}>
      <Suspense>
        <Blattband orte={orte} regal={pfadFuer('/mein-bereich/hilfe', sprache)} text={t('band')} />
      </Suspense>
    </div>
  );
}
