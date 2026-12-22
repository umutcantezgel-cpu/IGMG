import { FlaskConical } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';

/**
 * Hinweis der Vorführung (ADR 0052 Nr. 9) über jedem öffentlichen Formular: Testversion, bitte nur ausgedachte
 * Beispieldaten – dort lesen andere über den Testzugang mit, was jemand absendet. Ob Vorführung ist, entscheidet
 * `vorfuehrung()` beim Bau (wie der Kopf, `Header.tsx`): keine Cookies, keine Header, die Seite bleibt statisch. Außerhalb
 * der Vorführung nichts.
 *
 * Einbau über die Insel, damit er über dem Formular steht und Schrittwechsel und Fehler übersteht:
 * `<FormularInsel hinweis={<FormularTestHinweis sprache={sprache} />} …>`. `children`: Zusatz eines Formulars (die
 * Voranmeldung zeigt dort die Beispiel-IBAN, `VoranmeldungTestHinweis`). Kein Überschriftenelement: Der Hinweis steht
 * zwischen der Überschrift des Abschnitts und seinem Formular und soll die Gliederung nicht teilen.
 */
export async function FormularTestHinweis({ sprache, children }: { sprache: 'de' | 'tr' | 'en'; children?: ReactNode }) {
  if (!vorfuehrung()) return null;
  const t = await getTranslations({ locale: sprache, namespace: 'formulare.testversion' });
  return (
    <div
      role="note"
      aria-labelledby="formular-testversion"
      className="mb-10 flex flex-col gap-3 rounded-md border-2 border-warnung bg-warnung-toenung p-5 text-tinte"
    >
      <p id="formular-testversion" className="flex items-center gap-3 text-20 font-bold">
        <FlaskConical aria-hidden className="size-6 shrink-0 text-warnung" />
        {t('titel')}
      </p>
      <p className="max-w-text">{t('text')}</p>
      {children}
    </div>
  );
}
