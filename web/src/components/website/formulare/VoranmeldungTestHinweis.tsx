import { Copy } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { KopierKnopf } from '@/components/website/spenden/KopierKnopf';
import { BEISPIEL_IBANS } from '@/lib/lernen/schueler';

/**
 * Hinweis der Vorführung am Feld „IBAN“ (ADR 0052 Nr. 9, ADR 0054): Der Satz mit der Beispiel-IBAN der Bundesbank steht als
 * Hinweis am Feld, hier darunter der Knopf zum Kopieren. Nur im Schritt „Beitrag“ – vorher braucht sie niemand. Den allgemeinen
 * Hinweis „Testversion“ trägt die Seite (`FormularTestHinweis`). Ob Vorführung ist, entscheidet das Formular beim Rendern.
 */
export async function VoranmeldungTestHinweis({ sprache }: { sprache: 'de' | 'tr' | 'en' }) {
  const t = await getTranslations({ locale: sprache, namespace: 'voranmeldung.testversion' });
  return (
    <KopierKnopf
      text={BEISPIEL_IBANS[0]}
      kinder={
        <>
          <Copy aria-hidden className="size-5" />
          <span>{t('kopieren')}</span>
        </>
      }
      texte={{ kopiert: t('kopiert'), fehler: t('kopierenFehler') }}
    />
  );
}
