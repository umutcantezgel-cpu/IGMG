import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import type { Ziel } from '@/i18n/navigation';
import { KontoHuelle } from './KontoHuelle';
import { Tuerszene } from './Tuerszene';

/**
 * Rahmen der Konto-Einstiegsseiten (Anmelden, Registrieren, Einladung, Passwort, zweiter Faktor): links das Formular auf
 * dem Papier (h1), rechts die Haustür im Licht der Tageszeit, die auf das Formular antwortet (`Tuerszene`); am Telefon steht
 * die Tür als Band darüber. Darunter, wo sie hilft, eine kurze Einordnung, was das Gemeinde-Konto bietet.
 */
export async function KontoEinstieg({
  seite,
  sprachZiel,
  titel,
  untertitel,
  children,
  ohneEinordnung = false,
  konto,
}: {
  seite: string;
  sprachZiel: Ziel;
  titel: string;
  untertitel?: string;
  children: ReactNode;
  ohneEinordnung?: boolean;
  /** Angemeldet (z. B. Pflicht-Einrichtung des zweiten Faktors): Kopf mit Kontoschaltfläche statt „Anmelden“. */
  konto?: { anzeigename: string };
}) {
  const t = await getTranslations('konto.einordnung');
  const punkte = [t('punkt1'), t('punkt2'), t('punkt3'), t('punkt4')];
  return (
    <KontoHuelle seite={seite} sprachZiel={sprachZiel} konto={konto}>
      <div className="tuerszene">
        <div className="tuerszene-formular min-w-0">
          <p className="text-18 font-bold text-tinte-2">{t('kennung')}</p>
          <h1 className="mt-2 text-display-1 font-bold text-balance">{titel}</h1>
          {untertitel ? <p className="mt-4 max-w-text text-20 leading-einleitung text-pretty text-tinte-2">{untertitel}</p> : null}
          <div className="mt-8 max-w-140">{children}</div>
        </div>
        <Tuerszene />
      </div>
      {ohneEinordnung ? null : (
        <section aria-labelledby="einordnung-titel" data-vor-fuss="tiefgruen" className="bg-gruen-950 text-weiss">
          <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
            <div className="grid gap-x-16 gap-y-5 lg:grid-cols-2 lg:items-end">
              <h2 id="einordnung-titel" className="text-display-1 font-bold text-balance">
                {t('titel')}
              </h2>
              <p className="max-w-text text-20 leading-einleitung text-pretty text-gruen-100 md:text-24 md:leading-snug">{t('text')}</p>
            </div>
            <ul className="mt-10 grid gap-x-8 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
              {punkte.map((text) => (
                <li
                  key={text}
                  className="flex gap-4 border-t-2 border-gold py-5 text-20 leading-snug font-bold lg:flex-col lg:gap-10 lg:py-6 lg:text-24"
                >
                  <span aria-hidden className="mt-0.5 size-6 shrink-0 bg-gold sternform lg:size-9" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </KontoHuelle>
  );
}
