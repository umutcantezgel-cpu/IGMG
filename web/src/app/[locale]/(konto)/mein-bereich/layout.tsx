import '@/app/gestaltung/handbuch.css';
import { getLocale, getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { Hilfeblatt } from '@/components/handbuch/Hilfeblatt';
import { holeBlatttexte, holeKapiteltexte } from '@/components/handbuch/holeTexte';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { eigeneBaende, orteVon } from '@/lib/handbuch/mein-bereich';
import { hatZugang } from '@/lib/konto/zugang';
import { ladeKonto } from '@/lib/rechte/gemeinde';

/**
 * „Mein Bereich“: Hier liegt nur das Blatt „So geht das“ (Welle 29), damit es beim Seitenwechsel offen bleibt. Kopf, Leiste und Fuß
 * bringt jede Seite selbst mit (`MeinBereichRahmen`), auch die Prüfung des Kontos.
 */
export default async function MeinBereichLayout({ children }: LayoutProps<'/[locale]/mein-bereich'>) {
  const konto = await ladeKonto();
  return (
    <div className="hb-platz" data-haus="" data-kind={konto?.istKind ? '' : undefined}>
      {children}
      <Suspense>
        <Hausblatt />
      </Suspense>
    </div>
  );
}

async function Hausblatt() {
  const [konto, sprache] = await Promise.all([ladeKonto(), getLocale() as Promise<Locale>]);
  if (!konto || !hatZugang(konto)) return null;
  const t = await getTranslations('bereichshilfe');
  return (
    <Hilfeblatt
      orte={orteVon(eigeneBaende(konto, sprache), sprache)}
      regal={pfadFuer('/mein-bereich/hilfe', sprache)}
      quelle={`/api/mein/hilfe/blatt?sprache=${sprache}`}
      texte={holeBlatttexte(t)}
      kapiteltexte={holeKapiteltexte(t, sprache)}
    />
  );
}
