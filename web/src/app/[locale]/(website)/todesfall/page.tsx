import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Blaetter } from '@/components/website/todesfall/Blaetter';
import { Erreichen } from '@/components/website/todesfall/Erreichen';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('todesfall');
  // Erst nach der Freigabe durch Vorstand, Imam und Rechtsberatung in die Suchmaschinen (M-167); auf der Website ist sie zu finden
  const meta = await metadatenFuer({ pfad: '/todesfall', titel: t('titel'), beschreibung: t('metaBeschreibung') });
  return { ...meta, robots: { index: false, follow: true } };
}

/**
 * Die leise Seite (Welle 24, Block O): Wer nachts nach einem Todesfall sucht, liest hier zuerst einen Satz und eine Nummer. Kein
 * Schmuck, keine Bewegung, keine Gebetsleiste, keine Daumenleiste, kein „Weiter mit“. Jede Frist trägt ihr Gesetz; zu Waschung
 * und Gebet steht nur der Weg zum Imam (KI-Regel, ADR 0030). Bis Vorstand, Imam und Rechtsberatung gelesen haben, ist die
 * Seite als Entwurf gekennzeichnet (M-167).
 */
export default async function TodesfallSeite() {
  const [t, kontakt] = await Promise.all([getTranslations('todesfall'), ladeSeiteninhalt('kontakt')]);
  return (
    <Seitenrahmen
      bereich="moschee"
      seite="todesfall"
      sprachZiel="/todesfall"
      pfad={[{ label: t('titel') }]}
      leiste={null}
      weiter={false}
      daumen={false}
    >
      <div className="bg-papier">
        <div className="trauer mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-12 px-4 pt-8 pb-abschnitt md:px-8 md:pt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="flex flex-col gap-8 lg:sticky lg:top-8 lg:self-start">
            <div className="flex flex-col gap-4">
              <h1 className="text-36 leading-ueberschrift font-bold text-balance hyphens-manual md:text-48">{t('titel')}</h1>
              <p className="max-w-text text-20 leading-einleitung text-balance md:text-24">{t('beileid')}</p>
            </div>
            <Erreichen kontakt={kontakt} />
          </div>
          <Blaetter />
        </div>
      </div>
    </Seitenrahmen>
  );
}
