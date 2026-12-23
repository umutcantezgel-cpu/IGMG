import { Check } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

/**
 * Abschnitt „Allgemeine Informationen“ (design/QuranCourses.dc.html Z29–35, Blatt S19 Abschnitt 3): Voraussetzungen und
 * „Was Sie mitbringen sollten“ als zwei große Listen, ruhig auf Papier nach der blauen Fläche. Feste Texte aus
 * messages/bereiche/korankurse.json.
 */
export async function AllgemeineInformationen() {
  const t = await getTranslations('korankurse');
  return (
    <section aria-labelledby="info">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:gap-10 md:px-8">
        <h2 id="info" className="text-display-2">
          {t('infoUeberschrift')}
        </h2>
        <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
          <Liste ueberschrift={t('voraussetzungen')} eintraege={[t('vor1'), t('vor2'), t('vor3'), t('vor4')]} />
          <Liste ueberschrift={t('mitbringen')} eintraege={[t('mit1'), t('mit2'), t('mit3'), t('mit4')]} />
        </div>
      </div>
    </section>
  );
}

function Liste({ ueberschrift, eintraege }: { ueberschrift: string; eintraege: string[] }) {
  return (
    <div>
      <h3 className="pb-4 text-24 md:text-30">{ueberschrift}</h3>
      <ul className="border-t-2 border-tinte">
        {eintraege.map((eintrag) => (
          <li key={eintrag} className="flex items-start gap-3 border-b border-tinte/25 py-3 text-20 leading-snug">
            <Check aria-hidden className="mt-0.5 size-6 shrink-0 text-tuerkis" />
            {eintrag}
          </li>
        ))}
      </ul>
    </div>
  );
}
