import { getTranslations } from 'next-intl/server';
import { Verweisliste, type VerweisEintrag } from '@/components/website/dachverband/Verweisliste';
import { nachFaechern, type Fach } from '@/lib/dachverband/ordnung';
import { cn } from '@/lib/utils';

/** Jedes Fach hat seine Glasur; ab `lg` gehen die vier Felder zu einer Wand auf. */
const FLAECHE: Record<Fach, string> = {
  verband: 'bg-zypresse text-weiss [--linie:var(--color-gold)] lg:row-span-2',
  alltag: 'bg-salbei text-weiss [--linie:var(--color-gold)]',
  dabei: 'bg-gold text-gruen-950 [--linie:var(--color-gruen-950)]',
  lesen: 'bg-gruen-950 text-weiss [--linie:var(--color-gold)] lg:col-span-2',
};

/**
 * „Mehr bei der IGMG“ (ADR 0055): die Verweise des Seiteninhalts als vier glasierte Felder nach der Frage, mit der jemand
 * kommt – der Verband, der Alltag, das Dabeisein, das Lesen. Nur Links, keine Bilder, keine Anfrage beim Aufruf (K-14).
 */
export async function Mehr({ eintraege }: { eintraege: readonly VerweisEintrag[] }) {
  const t = await getTranslations('dachverband');
  const faecher = nachFaechern(eintraege);
  if (!faecher.length) return null;
  return (
    <section aria-labelledby="igmg-mehr" className="bg-licht-hauch">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:gap-12 md:px-8">
        <h2 id="igmg-mehr" className="text-display-1 font-bold text-balance">
          {t('mehrTitel')}
        </h2>
        <ul className="grid items-stretch gap-3 md:gap-4 lg:grid-cols-2">
          {faecher.map(({ fach, eintraege: verweise }) => (
            <li key={fach} className={cn('flex min-w-0 flex-col gap-6 rounded-lg p-5 md:p-8', FLAECHE[fach])}>
              <h3
                className={cn(
                  'border-b-4 border-(--linie) pb-4 leading-tight font-bold text-balance',
                  fach === 'verband' ? 'text-display-2' : 'text-30 md:text-36',
                )}
              >
                {t(`mehrFaecher.${fach}`)}
              </h3>
              <Verweisliste
                eintraege={verweise}
                ton="flaeche"
                className={cn(
                  '-mt-6 border-b-0 [&>li:first-child]:border-t-0',
                  fach === 'lesen' && 'lg:grid lg:grid-cols-2 lg:gap-x-12 lg:[&>li:nth-child(2)]:border-t-0',
                )}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
