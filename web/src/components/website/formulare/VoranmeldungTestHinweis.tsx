import { Copy } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { FormularTestHinweis } from '@/components/formular/FormularTestHinweis';
import { KopierKnopf } from '@/components/website/spenden/KopierKnopf';
import { BEISPIEL_IBANS } from '@/lib/lernen/schueler';
import { ibanAnzeige } from '@/lib/spenden/girocode';

/**
 * Hinweis der Vorführung (ADR 0052 Nr. 9, ADR 0054) über dem Anmeldeformular: der allgemeine Hinweis aller öffentlichen
 * Formulare (`FormularTestHinweis`: Testversion, bitte nur ausgedachte Beispieldaten), mit Beitrag dazu die Beispiel-IBAN
 * der Bundesbank – gut lesbar, zum Markieren und Kopieren. Ob Vorführung ist, entscheidet `FormularTestHinweis` beim Bau;
 * die Seite bleibt statisch. Außerhalb der Vorführung nichts.
 */
export async function VoranmeldungTestHinweis({ sprache, beitrag }: { sprache: 'de' | 'tr' | 'en'; beitrag: boolean }) {
  if (!beitrag) return <FormularTestHinweis sprache={sprache} />;
  const t = await getTranslations({ locale: sprache, namespace: 'voranmeldung.testversion' });
  return (
    <FormularTestHinweis sprache={sprache}>
      <div className="flex flex-col items-start gap-2">
        <p className="max-w-text">{t('iban')}</p>
        <p translate="no" className="text-18 font-bold tabular-nums select-all md:text-20">
          {ibanAnzeige(BEISPIEL_IBANS[0])}
        </p>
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
      </div>
    </FormularTestHinweis>
  );
}
