import { getTranslations } from 'next-intl/server';
import { Verweisliste } from '@/components/website/dachverband/Verweisliste';
import { Ding } from '@/components/website/ornament/Dinge';

/** Angaben aus der Satzung der IGMG in dieser Reihenfolge: § 4.4 (wer, zu welcher Gemeinde), § 5 (Antrag), § 7.3 (Beitrag). */
export const FOERDER_PUNKTE = ['wer', 'gemeinde', 'antrag', 'beitrag'] as const;

/**
 * Abschnitt „Fördermitglied der IGMG“ am Ende von /mitglied-werden (Plan Marktstart P7): eigene Worte nach der
 * Satzung der IGMG (§ 4.4, § 5, § 7.3), klar getrennt von der Anmeldung zur Gemeinde – zwei verschiedene Vereine. Das
 * Antragsformular des Dachverbands wird nur verlinkt, nicht eingebettet (fremdes Formular mit reCAPTCHA, K-14). Keine
 * Beträge. Server-Komponente ohne Client-Code (K-12).
 */
export async function FoerdermitgliedKasten() {
  const t = await getTranslations('mitglied.foerder');
  return (
    <section
      aria-labelledby="mitglied-foerder"
      data-mitglied="foerder"
      className="flex flex-col gap-x-16 gap-y-5 border-t-2 border-tinte pt-6 md:grid md:grid-cols-2"
    >
      <h2 id="mitglied-foerder" className="flex items-center gap-4 text-display-2 text-balance md:col-span-2">
        <Ding name="saeulen" className="size-14 shrink-0 md:size-18" />
        {t('titel')}
      </h2>
      <div className="flex flex-col items-start gap-4">
        <p className="max-w-text text-20 leading-einleitung text-pretty">{t('text')}</p>
        <Verweisliste eintraege={['mitgliedschaft', 'satzung']} mitBeschreibung={false} />
      </div>
      <div className="flex flex-col gap-3">
        <h3 id="mitglied-foerder-satzung" className="font-text text-20 font-bold">
          {t('punkteTitel')}
        </h3>
        <ul
          aria-labelledby="mitglied-foerder-satzung"
          className="divide-y divide-linie border-y border-tinte text-18 text-pretty text-tinte-2 *:py-3"
        >
          {FOERDER_PUNKTE.map((p) => (
            <li key={p}>{t(`punkte.${p}`)}</li>
          ))}
        </ul>
        <p className="text-16 text-tinte-2">{t('quelle')}</p>
      </div>
    </section>
  );
}
