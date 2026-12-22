import { getTranslations } from 'next-intl/server';
import { Text } from '@/components/website/Text';
import { waehle, type Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { IgmgInhalt } from '@/lib/validierung/seiteninhalte/igmg';

/**
 * Reiter „Geschichte“: Stationen in fester Reihenfolge als Register (ADR 0055) – das Jahr so groß wie eine Überschrift,
 * der Text daneben. Marken ohne einzelnes Jahr („1960er und 1970er Jahre“, „Heute“) stehen eine Stufe kleiner.
 */
export async function Geschichte({ inhalt, sprache }: { inhalt: IgmgInhalt; sprache: Sprache }) {
  const t = await getTranslations('igmg');
  return (
    <section aria-labelledby="igmg-geschichte" className="bg-licht-hauch">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:gap-14 md:px-8">
        <h2 id="igmg-geschichte" className="text-display-2 font-bold text-balance">
          {t('geschichteTitel')}
        </h2>
        <ol className="flex flex-col border-b-2 border-tinte">
          {inhalt.geschichte.eintraege.map((eintrag, i) => (
            <li
              key={i}
              className="grid items-start gap-x-16 gap-y-2 border-t-2 border-tinte py-6 md:py-9 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
            >
              <Text
                feld={eintrag.label}
                sprache={sprache}
                als="strong"
                className={cn(
                  'zeit font-bold text-balance',
                  /^\d{4}$/.test(waehle(eintrag.label, sprache).text)
                    ? 'text-[clamp(3.5rem,2.4rem+4.6vw,6rem)] leading-none!'
                    : 'text-30 leading-tight md:text-36',
                )}
              />
              <Text
                feld={eintrag.text}
                sprache={sprache}
                als="p"
                className="max-w-einleitung text-18 text-pretty md:pt-1.5 md:text-20 md:leading-einleitung"
              />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
