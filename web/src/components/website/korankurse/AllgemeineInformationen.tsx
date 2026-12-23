import { Check } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Packliste } from './Packliste';

/**
 * Abschnitt „Allgemeine Informationen“ (design/QuranCourses.dc.html Z29–35, Blatt S19 Abschnitt 3): „Was Sie mitbringen sollten“ als
 * Dinge auf dem Tisch, daneben die Voraussetzungen als große Zeilen. Feste Texte aus messages/bereiche/korankurse.json.
 */
export async function AllgemeineInformationen() {
  const t = await getTranslations('korankurse');
  return (
    <section aria-labelledby="info" className="goldbuehne text-tinte">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:gap-16 md:px-8">
        <h2 id="info" className="text-display-2 font-bold">
          {t('infoUeberschrift')}
        </h2>
        <div className="flex flex-col gap-4 md:gap-8">
          <h3 className="text-24 font-bold md:text-36">{t('mitbringen')}</h3>
          <Packliste eintraege={[t('mit1'), t('mit2'), t('mit3'), t('mit4')]} />
        </div>
        <div className="grid gap-x-16 gap-y-4 border-t-2 border-tinte pt-5 md:gap-y-5 md:pt-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <h3 className="text-24 font-bold md:text-36">{t('voraussetzungen')}</h3>
          <ul className="grid gap-x-12 gap-y-3 md:grid-cols-2">
            {[t('vor1'), t('vor2'), t('vor3'), t('vor4')].map((eintrag) => (
              <li key={eintrag} className="flex items-start gap-3 text-18 leading-snug font-medium md:text-24">
                <Check aria-hidden className="mt-0.5 size-7 shrink-0" />
                {eintrag}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
