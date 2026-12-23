import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';

/**
 * Querlink „Umra im Ramadan“ auf /ramadan (Plan Marktstart P4): kurzer Absatz unter einer kräftigen Linie mit einem internen Link auf /hadsch-umra.
 * Eigene Komponente mit eigenen Texten (`hadschUmra.ramadan`), damit die Ramadan-Seite nur eine Zeile braucht.
 * Server-Komponente ohne Client-JavaScript (K-12).
 */
export async function UmraImRamadan() {
  const t = await getTranslations('hadschUmra.ramadan');
  return (
    <section aria-labelledby="ramadan-umra" className="flex flex-col gap-4 border-t-2 border-current pt-6">
      <h2 id="ramadan-umra" className="text-30 leading-tight font-bold text-balance">
        {t('titel')}
      </h2>
      <p className="max-w-text text-18 text-pretty">{t('text')}</p>
      <Link
        href="/hadsch-umra"
        className="inline-flex min-h-12 items-center gap-2 self-start text-18 font-bold text-current underline decoration-2 underline-offset-6 hover:text-current"
      >
        {t('link')}
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </section>
  );
}
