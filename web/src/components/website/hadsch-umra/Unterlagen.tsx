import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { waehle } from '@/lib/i18n/inhalt';
import type { HadschUmraInhalt } from '@/lib/validierung/seiteninhalte/hadsch-umra';
import { ZielLink } from './ZielLink';

/**
 * Unterlagen zum Herunterladen (Plan Marktstart P4) als Register (ADR 0055): vorn die Sprache und die Ausgabe, daneben groß
 * der Titel als Link zur Seite bei IGMG Reisen bzw. der IGMG (mit Sprachhinweis zur Zielseite); die ganze Zeile ist der
 * Link. Nur Links, keine Dateien von fremden Hosts beim Aufruf (K-14). Server-Komponente.
 */
export async function Unterlagen({ unterlagen, sprache }: { unterlagen: HadschUmraInhalt['unterlagen']; sprache: Locale }) {
  const t = await getTranslations({ locale: sprache, namespace: 'hadschUmra.unterlagen' });
  return (
    <ul className="border-b-2 border-tinte">
      {unterlagen.map((u, i) => {
        const titel = waehle(u.titel, sprache);
        return (
          <li
            key={i}
            className="relative grid gap-x-10 gap-y-1 border-t-2 border-tinte py-5 transition-colors duration-(--dauer-rueckmeldung) hover:bg-sand md:grid-cols-[minmax(0,3fr)_minmax(0,7fr)] md:items-baseline md:py-6"
          >
            <p className="text-18 text-tinte-2">
              {t(`sprache.${u.sprache}`)}
              {u.jahr ? <span className="md:block">{` · ${t('jahr', { jahr: u.jahr })}`}</span> : null}
            </p>
            <ZielLink
              ziel={u.url}
              sprache={sprache}
              text={titel.text}
              textLang={titel.rueckfall ? 'de' : undefined}
              className="w-full justify-between font-display text-24 leading-tight no-underline after:absolute after:inset-0 md:text-30"
            />
          </li>
        );
      })}
    </ul>
  );
}
