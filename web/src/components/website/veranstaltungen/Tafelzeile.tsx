import { Soup } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { cn } from '@/lib/utils';

/** Leere Teller je Veranstaltung an ihrem nächsten Tag */
export type FreieTeller = ReadonlyMap<string, number>;

/**
 * „Wer bringt etwas mit? Noch 14 Teller sind leer.“ in der Liste der Termine; der ganze Eintrag führt schon zur Tafel. Die Frage steht
 * davor, sonst klingt die Zahl nach freien Plätzen beim Essen.
 */
export async function Tafelzeile({ frei, className }: { frei: number | undefined; className?: string }) {
  if (!frei) return null;
  const t = await getTranslations('tafel');
  return (
    <p className={cn('flex items-start gap-2 text-18 leading-snug text-gruen-800', className)}>
      <Soup aria-hidden className="mt-0.5 size-5 shrink-0" />
      <span>
        <strong>{t('wer')}</strong> <span className="inline-block">{t('nochFrei', { n: frei })}</span>
      </span>
    </p>
  );
}
