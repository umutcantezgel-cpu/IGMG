import { getTranslations } from 'next-intl/server';
import { type ReactNode, Suspense } from 'react';
import { HilfeBand } from './HilfeBand';
import { FachKennung, ModulFliese } from './shell/ModulFliese';

/**
 * Kopf jeder Verwaltungsseite (H-B06): Kennung der Gruppe, Titel als h1 im Display, optional
 * eine Einleitung im Lesemaß und rechts eine Aktion (Knopf). Auf dem Telefon steht die Aktion in voller Breite unter dem
 * Titel, und der Kopf rückt an den Rücksprung darüber heran.
 * Rechts oben hängt das Stoffband „So geht das“ (`HilfeBand`); der Kopf hält ihm den Platz frei.
 * Links die Fliese des Bereichs (`ModulFliese`). Die Kennung nennt das Fach der Seitenleiste (`FachKennung`).
 */
export async function VerwaltungsKopf({
  titel,
  kennung,
  einleitung,
  aktion,
  titelLang,
}: {
  titel: string;
  kennung?: string;
  einleitung?: ReactNode;
  aktion?: ReactNode;
  titelLang?: string;
}) {
  const t = await getTranslations('verwaltung');
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 md:pr-24 max-md:[&>[data-slot=button]]:w-full max-md:[a+&]:-mt-6">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 items-center gap-4 md:gap-5">
          {/* Bis der Pfad bekannt ist, steht eine leere Fliese da: Der Titel springt nicht */}
          <Suspense fallback={<span aria-hidden className="size-14 shrink-0 bg-minze sternform md:size-20" />}>
            <ModulFliese />
          </Suspense>
          <div className="flex min-w-0 flex-col">
            {kennung ? (
              <span className="text-18 font-bold text-tinte-2">
                <Suspense fallback={<span className="opacity-0">{kennung}</span>}>
                  <FachKennung
                    kennung={kennung}
                    gruppen={[t('shell.gruppe.inhalte'), t('shell.gruppe.kommunikation'), t('shell.gruppe.betrieb')]}
                    faecher={{
                      website: t('sprungwand.fach.website'),
                      unterricht: t('sprungwand.fach.unterricht'),
                      religion: t('sprungwand.fach.religion'),
                      aushang: t('sprungwand.fach.aushang'),
                      kommunikation: t('sprungwand.fach.kommunikation'),
                      betrieb: t('sprungwand.fach.betrieb'),
                    }}
                  />
                </Suspense>
              </span>
            ) : null}
            <h1 lang={titelLang} className="text-display-2 font-bold wrap-anywhere max-md:hyphens-auto">
              {titel}
            </h1>
          </div>
        </div>
        {einleitung ? (
          <p className="max-w-einleitung text-18 leading-snug text-pretty text-tinte-2 md:text-20 md:leading-einleitung">{einleitung}</p>
        ) : null}
      </div>
      {aktion}
      <HilfeBand />
    </div>
  );
}
