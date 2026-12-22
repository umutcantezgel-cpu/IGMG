import { ChevronDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Text } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { SpendenAnsicht, SpendenZweckAnsicht } from '@/lib/spenden/ansicht';
import { GiroCode } from './GiroCode';

/**
 * Spendenzwecke als Register: Zweck groß, daneben Erklärung und Verwendungszweck. Bei mehreren Zwecken klappt jede Zeile
 * ihren eigenen GiroCode auf; groß steht der erste in der Bankverbindung.
 */
export async function Zwecke({
  zwecke,
  zweckTitel,
  sprache,
}: {
  zwecke: SpendenAnsicht['zwecke'];
  zweckTitel: (z: SpendenZweckAnsicht) => string;
  sprache: Sprache;
}) {
  const t = await getTranslations('spenden');
  return (
    <section aria-labelledby="spenden-zwecke" className="flex flex-col gap-8">
      <h2 id="spenden-zwecke" className="text-display-2 font-bold text-balance">
        {t('zwecke.titel')}
      </h2>
      <ul className="border-b-2 border-tinte">
        {zwecke.map((z) => (
          <li
            key={z.schluessel}
            className="grid items-baseline gap-x-16 gap-y-3 border-t-2 border-tinte py-6 md:py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
          >
            <h3 className="text-30 leading-tight font-bold text-balance md:text-36">
              {z.titel ? <Text feld={z.titel} sprache={sprache} /> : t('allgemeinTitel')}
            </h3>
            <div className="flex flex-col gap-3">
              {z.beschreibung ? (
                <Text
                  feld={z.beschreibung}
                  sprache={sprache}
                  als="p"
                  className="max-w-text text-20 leading-normal text-pretty text-tinte-2"
                />
              ) : z.titel ? null : (
                <p className="max-w-text text-20 leading-normal text-pretty text-tinte-2">{t('allgemeinText')}</p>
              )}
              <p className="text-20">
                {t('zwecke.verwendungszweck')}: <strong>{z.verwendungszweck}</strong>
              </p>
              {zwecke.length > 1 ? (
                <details className="group">
                  <summary className="inline-flex min-h-12 cursor-pointer list-none items-center gap-2 text-20 font-bold text-gruen-800 underline decoration-tuerkis-hell decoration-2 underline-offset-6">
                    <ChevronDown aria-hidden className="size-5 shrink-0 group-open:rotate-180" />
                    {t('girocode.zeigen')}
                  </summary>
                  <div className="tritt-auf mt-3 w-64 max-w-full rounded-lg border-2 border-tinte bg-weiss p-2">
                    <GiroCode nutzlast={z.nutzlast} titel={t('girocode.label', { zweck: zweckTitel(z) })} className="block size-full" />
                  </div>
                </details>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
