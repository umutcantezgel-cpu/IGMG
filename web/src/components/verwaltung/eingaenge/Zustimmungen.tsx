import { Check } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { stern } from '@/lib/ornament/geometrie';

/**
 * Einwilligungen als Stempel in klaren Worten. Welcher Wortlaut galt (Schlüssel und Prüfsumme der Textfassung), steht als Nachweis
 * zum Aufklappen darunter: Gebraucht wird er nur, wenn jemand nachfragt.
 */
export async function Zustimmungen({
  liste,
  zeitpunkt,
}: {
  liste: { textSchluessel: string; textVersion: string; erteiltAm: Date }[];
  zeitpunkt: (d: Date) => string;
}) {
  const t = await getTranslations('verwaltung.eingaenge');
  if (!liste.length) return <p className="text-tinte-2">{t('detail.keineEinwilligung')}</p>;
  const name = (k: string) => {
    const kurz = k.replaceAll('.', '_');
    return t.has(`zustimmung.${kurz}` as never) ? t(`zustimmung.${kurz}` as never) : k;
  };
  const erteilt = [...new Set(liste.map((e) => zeitpunkt(e.erteiltAm)))];
  return (
    <>
      <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {liste.map((e) => (
          <li key={e.textSchluessel} className="flex items-center gap-3 text-18 leading-snug font-bold">
            <span aria-hidden className="relative grid size-11 shrink-0 place-items-center text-gruen-700">
              <svg viewBox="-24 -24 48 48" className="absolute inset-0 size-full">
                <path d={stern(8, 22, 17)} className="fill-gruen-100 stroke-current" strokeWidth="2" />
              </svg>
              <Check className="relative size-5" strokeWidth={3} />
            </span>
            {name(e.textSchluessel)}
          </li>
        ))}
      </ul>
      <details className="text-16 text-tinte-2">
        <summary className="inline-flex min-h-12 cursor-pointer items-center underline underline-offset-4">
          {erteilt.length === 1 ? t('detail.erteiltAm', { datum: erteilt[0]! }) : t('detail.nachweis')}
        </summary>
        <ul className="flex flex-col gap-2 pb-2">
          {liste.map((e) => (
            <li key={e.textSchluessel} className="wrap-anywhere">
              {t('detail.einwilligungZeile', {
                text: e.textSchluessel,
                datum: zeitpunkt(e.erteiltAm),
                version: e.textVersion.slice(0, 12),
              })}
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
