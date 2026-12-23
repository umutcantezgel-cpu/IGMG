import { getTranslations } from 'next-intl/server';
import { Text } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { IgmgInhalt } from '@/lib/validierung/seiteninhalte/igmg';

/**
 * Reiter „Bedeutung“: was der Name Millî Görüş bedeutet. Die Frage groß, die Antwort als Lesetext auf Kobalt – ohne
 * Muster, denn der Text nennt Koranstellen (ADR 0055).
 */
export async function Bedeutung({ inhalt, sprache }: { inhalt: IgmgInhalt; sprache: Sprache }) {
  const t = await getTranslations('igmg');
  return (
    <section aria-labelledby="igmg-bedeutung" className="bg-zypresse text-weiss">
      <div className="mx-auto grid max-w-(--container-inhalt) items-start gap-x-16 gap-y-10 px-4 py-abschnitt md:px-8 lg:grid-cols-2">
        <h2 id="igmg-bedeutung" className="text-display-1 font-bold text-balance lg:sticky lg:top-10">
          {t('bedeutungTitel')}
        </h2>
        <div className="flex flex-col gap-6 text-20 leading-einleitung text-pretty">
          {inhalt.bedeutung.absaetze.map((absatz, i) => (
            <Text key={i} feld={absatz} sprache={sprache} als="p" className={i === 0 ? 'md:text-24' : undefined} />
          ))}
        </div>
      </div>
    </section>
  );
}
