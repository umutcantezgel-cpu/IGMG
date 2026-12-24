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
 * der Überschrift des Abschnitts und seinem Formular und soll die Gliederung nicht teilen. Eine Zeile ohne Kasten (Welle 21): Der
 * entscheidende Satz steht immer da, die Einzelheiten klappen auf.
 */
export async function FormularTestHinweis({ sprache }: { sprache: 'de' | 'tr' | 'en' }) {
  if (!vorfuehrung()) return null;
  const t = await getTranslations({ locale: sprache, namespace: 'formulare.testversion' });
  return (
    <div role="note" aria-labelledby="formular-testversion" className="mb-4 text-tinte lg:mb-6">
      <details data-testversion="" className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 py-2 text-16 leading-snug sm:text-18">
          <FlaskConical aria-hidden className="size-5 shrink-0 text-warnung" />
          <span id="formular-testversion" className="flex-1 text-pretty">
            {t.rich('titel', { b: (teile) => <strong>{teile}</strong> })}
          </span>
          <ChevronDown aria-hidden className="size-5 shrink-0 group-open:rotate-180" />
        </summary>
        <p className="max-w-text ps-7.5 pb-4 text-16 text-tinte-2 sm:text-18">{t('text')}</p>
      </details>
    </div>
  );
}
