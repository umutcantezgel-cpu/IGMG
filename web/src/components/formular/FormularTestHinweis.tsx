import { ChevronDown, FlaskConical } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';

/**
 * Hinweis der Vorführung (ADR 0052 Nr. 9) über jedem öffentlichen Formular: Testversion, bitte nur ausgedachte
 * Beispieldaten – dort lesen andere über den Testzugang mit, was jemand absendet. Ob Vorführung ist, entscheidet
 * `vorfuehrung()` beim Bau (wie der Kopf, `Header.tsx`): keine Cookies, keine Header, die Seite bleibt statisch. Außerhalb
 * der Vorführung nichts.
 *
 * Einbau über die Insel, damit er über dem Formular steht und Schrittwechsel und Fehler übersteht:
 * `<FormularInsel hinweis={<FormularTestHinweis sprache={sprache} />} …>`. Kein Überschriftenelement: Der Hinweis steht zwischen
 * der Überschrift des Abschnitts und seinem Formular und soll die Gliederung nicht teilen. Er beginnt offen; mehrstufige
 * Formulare klappen ihn ab dem zweiten Schritt zu (`FormularInsel`).
 */
export async function FormularTestHinweis({ sprache }: { sprache: 'de' | 'tr' | 'en' }) {
  if (!vorfuehrung()) return null;
  const t = await getTranslations({ locale: sprache, namespace: 'formulare.testversion' });
  return (
    <div
      role="note"
      aria-labelledby="formular-testversion"
      className="mb-6 rounded-md border-2 border-warnung bg-warnung-toenung text-tinte lg:mb-10"
    >
      <details open data-testversion="" className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 text-18 font-bold group-open:pt-2 group-open:text-20 md:px-5">
          <FlaskConical aria-hidden className="size-6 shrink-0 text-warnung" />
          <span id="formular-testversion" className="flex-1">
            {t('titel')}
          </span>
          <ChevronDown aria-hidden className="size-6 shrink-0 group-open:rotate-180" />
        </summary>
        <p className="max-w-text px-4 pt-1 pb-5 md:px-5">{t('text')}</p>
      </details>
    </div>
  );
}
